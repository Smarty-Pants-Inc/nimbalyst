#!/usr/bin/env node

const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const productRoot = path.resolve(__dirname, '..');
const defaultDesignPath = path.join(productRoot, 'DESIGN.md');
const defaultCssPath = path.join(
  productRoot,
  'packages/runtime/src/editor/themes/AgentElementsThemeAliases.css',
);
const generatorPath = path.join(productRoot, 'scripts/generate-agent-elements-theme-aliases.cjs');
const defaultRevertedToolRadius = '10px';
const expectedDesignShapeSha256 = '37a18078c20837acf7f393bd4908f4ad3e3f9ab5b518046198f6f4eb8e6db200';
const designSupportTokenBlock = [
  'motion:',
  '  duration-fast: 150ms',
  '  duration-entry: 180ms',
  '  duration-emphasis: 220ms',
  '  duration-pulse: 1.2s',
  '  stagger-row: 60ms',
  '  stagger-item: 80ms',
  '  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"',
  '  ease-pulse: ease-out',
  '  shimmer-duration: 1.2s',
  '',
].join('\n');

function usage() {
  return `Usage:
  node scripts/apply-agent-elements-design-state.cjs --state <accepted|reverted> --value <css-length> [--reverted-value <css-length>] [--check] [--render-only --design-out <path> --css-out <path>] [--print-json]

Owns the Agent Elements product token transition for rounded.agent-tool:
DESIGN.md is the source of truth and AgentElementsThemeAliases.css is
regenerated from it. --check is read-only. --render-only writes only the
requested output paths for callers that need expected content. --reverted-value
comes from the source-patch descriptor when available and defaults to the
current first-slice pre-patch token value.
`;
}

function fail(message) {
  console.error(`apply-agent-elements-design-state: ${message}`);
  process.exit(1);
}

function requiredValue(argv, index, arg) {
  const value = argv[index + 1];
  if (!value) fail(`${arg} requires a value`);
  return value;
}

function parseArgs(argv) {
  const options = {
    check: false,
    cssOutPath: '',
    designOutPath: '',
    printJson: false,
    renderOnly: false,
    revertedValue: defaultRevertedToolRadius,
    state: '',
    value: '',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    }
    if (arg === '--check') {
      options.check = true;
      continue;
    }
    if (arg === '--print-json') {
      options.printJson = true;
      continue;
    }
    if (arg === '--render-only') {
      options.renderOnly = true;
      continue;
    }
    if (arg === '--state') {
      options.state = requiredValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === '--reverted-value') {
      options.revertedValue = requiredValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === '--value') {
      options.value = requiredValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === '--design-out') {
      options.designOutPath = path.resolve(requiredValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === '--css-out') {
      options.cssOutPath = path.resolve(requiredValue(argv, index, arg));
      index += 1;
      continue;
    }
    fail(`unknown argument ${arg}\n\n${usage()}`);
  }

  if (!['accepted', 'reverted'].includes(options.state)) {
    fail('--state must be accepted or reverted');
  }
  if (!/^[0-9.]+[a-z%]+$/i.test(options.value)) {
    fail('--value must be a CSS length, for example 7px');
  }
  if (!/^[0-9.]+[a-z%]+$/i.test(options.revertedValue)) {
    fail('--reverted-value must be a CSS length, for example 10px');
  }
  if (options.check && options.renderOnly) {
    fail('--check and --render-only are mutually exclusive');
  }
  if (options.renderOnly && (!options.designOutPath || !options.cssOutPath)) {
    fail('--render-only requires --design-out and --css-out');
  }
  return options;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function repoRelative(filePath) {
  return path.relative(productRoot, filePath).split(path.sep).join('/');
}

function ensureBranchSupportTokens(content) {
  let next = content;
  if (!/^\s*lg:\s*10px$/m.test(next)) {
    next = next.replace(/^(\s*md:\s*8px\r?\n)(\s*agent-base:\s*16px)$/m, `$1  lg: 10px\n$2`);
  }
  if (!/^motion:\s*$/m.test(next)) {
    next = next.replace(/^(\s*xxl:\s*16px\r?\n)(components:\s*)$/m, `$1${designSupportTokenBlock}$2`);
  }
  return next;
}

function normalizeDesignShape(content) {
  return ensureBranchSupportTokens(content)
    .replace(/^(\s*agent-tool:\s*)([^\n]+)$/m, '$1<RADIUS>')
    .replace(/Tool cards and code blocks use [0-9.]+[a-z%]+\./i, 'Tool cards and code blocks use <RADIUS>.');
}

function assertKnownDesignShape(content) {
  const supportedContent = ensureBranchSupportTokens(content);
  const shapeSha256 = sha256(normalizeDesignShape(supportedContent));
  if (shapeSha256 !== expectedDesignShapeSha256) {
    throw new Error(`DESIGN.md shape is unrecognized: expected ${expectedDesignShapeSha256}, got ${shapeSha256}`);
  }
  return supportedContent;
}

function setToolRadius(content, value) {
  const tokenLine = /^(\s*agent-tool:\s*)([^\n]+)$/m;
  if (!tokenLine.test(content)) {
    throw new Error('DESIGN.md does not contain rounded.agent-tool');
  }
  let next = content.replace(tokenLine, `$1${value}`);
  const prose = /Tool cards and code blocks use [0-9.]+[a-z%]+\./i;
  if (!prose.test(next)) {
    throw new Error('DESIGN.md does not contain the tool-card radius prose sentence');
  }
  next = next.replace(prose, `Tool cards and code blocks use ${value}.`);
  return next;
}

function targetDesignContent(state, acceptedValue, revertedValue, baselineDesign) {
  const baseline = assertKnownDesignShape(baselineDesign);
  return setToolRadius(baseline, state === 'accepted' ? acceptedValue : revertedValue);
}

function knownStateContent(state, acceptedValue, revertedValue, baselineDesign) {
  const designContent = targetDesignContent(state, acceptedValue, revertedValue, baselineDesign);
  return {
    designContent,
    cssContent: cssForDesignContent(designContent),
  };
}

function classifyCurrentSourceState(currentDesign, currentCss, acceptedValue, revertedValue) {
  if (!currentDesign || !currentCss) {
    return {
      recognized: false,
      status: 'missing',
    };
  }
  let accepted;
  let reverted;
  try {
    accepted = knownStateContent('accepted', acceptedValue, revertedValue, currentDesign);
    reverted = knownStateContent('reverted', acceptedValue, revertedValue, currentDesign);
  } catch (error) {
    return {
      recognized: false,
      status: 'dirty',
      reason: error.message,
    };
  }
  if (currentDesign === accepted.designContent && currentCss === accepted.cssContent) {
    return {
      accepted,
      recognized: true,
      reverted,
      status: 'accepted',
    };
  }
  if (currentDesign === reverted.designContent && currentCss === reverted.cssContent) {
    return {
      accepted,
      recognized: true,
      reverted,
      status: 'reverted',
    };
  }
  return {
    accepted,
    recognized: false,
    reason: 'DESIGN.md and generated CSS do not match the accepted or reverted design state',
    reverted,
    status: 'dirty',
  };
}

function cssForDesignContent(designContent) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smarty-agent-elements-design-state-'));
  const tempDesignPath = path.join(tempDir, 'DESIGN.md');
  const tempCssPath = path.join(tempDir, 'AgentElementsThemeAliases.css');
  try {
    fs.writeFileSync(tempDesignPath, designContent);
    const result = childProcess.spawnSync(
      process.execPath,
      [generatorPath, tempDesignPath, tempCssPath],
      {
        cwd: productRoot,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024,
      },
    );
    if (result.status !== 0) {
      throw new Error(`theme alias generation failed: ${(result.stderr || result.stdout || '').trim()}`);
    }
    return fs.readFileSync(tempCssPath, 'utf8');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function writeFileEnsuringDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const currentDesign = fs.existsSync(defaultDesignPath) ? fs.readFileSync(defaultDesignPath, 'utf8') : '';
  const currentCss = fs.existsSync(defaultCssPath) ? fs.readFileSync(defaultCssPath, 'utf8') : '';
  const currentSourceState = classifyCurrentSourceState(currentDesign, currentCss, options.value, options.revertedValue);
  const targetState = currentSourceState[options.state] || null;
  const designContent = targetState?.designContent || '';
  const cssContent = targetState?.cssContent || '';
  const summary = {
    schema: 'smarty-code.agent-elements-design-state.v1',
    state: options.state,
    token: 'rounded.agent-tool',
    acceptedValue: options.value,
    revertedValue: options.revertedValue,
    designPath: repoRelative(defaultDesignPath),
    cssPath: repoRelative(defaultCssPath),
    designSha256: designContent ? sha256(designContent) : '',
    cssSha256: cssContent ? sha256(cssContent) : '',
    currentDesignSha256: currentDesign ? sha256(currentDesign) : '',
    currentCssSha256: currentCss ? sha256(currentCss) : '',
    currentSourceState: currentSourceState.status,
    currentSourceRecognized: currentSourceState.recognized,
    currentSourceReason: currentSourceState.reason || '',
    status: 'pending',
  };

  if (options.check) {
    summary.designMatches = summary.currentDesignSha256 === summary.designSha256;
    summary.cssMatches = summary.currentCssSha256 === summary.cssSha256;
    summary.status = summary.designMatches && summary.cssMatches ? 'passed' : 'failed';
    if (options.printJson) {
      console.log(JSON.stringify(summary, null, 2));
    }
    if (summary.status !== 'passed') {
      fail(`${options.state} source state mismatch`);
    }
    console.log(`Agent Elements design state OK: ${options.state}; read-only check`);
    return;
  }

  if (options.renderOnly) {
    if (!targetState) {
      fail(`cannot render ${options.state} source state from current design source: ${currentSourceState.reason || currentSourceState.status}`);
    }
    writeFileEnsuringDir(options.designOutPath, designContent);
    writeFileEnsuringDir(options.cssOutPath, cssContent);
    summary.renderedDesignPath = options.designOutPath;
    summary.renderedCssPath = options.cssOutPath;
    summary.status = 'rendered';
  } else {
    if (!currentSourceState.recognized) {
      fail(`refusing to overwrite unrecognized current design source state: ${currentSourceState.status}${currentSourceState.reason ? `; ${currentSourceState.reason}` : ''}`);
    }
    if (!targetState) {
      fail(`cannot render ${options.state} source state from current design source: ${currentSourceState.reason || currentSourceState.status}`);
    }
    fs.writeFileSync(defaultDesignPath, designContent);
    fs.writeFileSync(defaultCssPath, cssContent);
    summary.status = 'applied';
  }

  if (options.printJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`Agent Elements design state ${summary.status}: ${options.state}`);
  }
}

try {
  main();
} catch (error) {
  fail(error.message);
}
