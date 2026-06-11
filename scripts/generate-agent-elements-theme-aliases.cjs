#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const productRoot = path.resolve(__dirname, '..');
const designPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(productRoot, 'DESIGN.md');
const outputPath = process.argv[3]
  ? path.resolve(process.argv[3])
  : path.join(productRoot, 'packages/runtime/src/editor/themes/AgentElementsThemeAliases.css');

const nimAliases = {
  '--an-background': 'var(--nim-bg)',
  '--an-background-secondary': 'var(--nim-bg-secondary)',
  '--an-background-tertiary': 'var(--nim-bg-tertiary)',
  '--an-foreground': 'var(--nim-text)',
  '--an-foreground-muted': 'var(--nim-text-muted)',
  '--an-foreground-subtle': 'var(--nim-text-faint)',
  '--an-border': 'var(--nim-border)',
  '--an-border-color': 'var(--nim-border)',
  '--an-border-color-strong': 'var(--nim-border-focus)',
  '--an-primary-color': 'var(--nim-primary)',
  '--an-success-color': 'var(--nim-success)',
  '--an-warning': 'var(--nim-warning)',
  '--an-warning-color': 'var(--nim-warning)',
  '--an-info-color': 'var(--nim-info)',
  '--an-user-message-bg': 'var(--nim-bg-secondary)',
  '--an-user-message-text': 'var(--nim-text)',
  '--an-input-background': 'var(--nim-bg)',
  '--an-input-border-color': 'var(--nim-border)',
  '--an-input-color': 'var(--nim-text)',
  '--an-input-placeholder-color': 'var(--nim-text-faint)',
  '--an-input-focus-border': 'var(--nim-border-focus)',
  '--an-input-focus-outline': 'var(--nim-border-focus)',
  '--an-focus-ring': 'var(--nim-border-focus)',
  '--an-button-primary-bg': 'var(--nim-primary)',
  '--an-button-primary-text': 'var(--nim-bg)',
  '--an-send-button-bg': 'var(--nim-primary)',
  '--an-send-button-color': 'var(--nim-bg)',
  '--an-tool-background': 'var(--nim-bg-secondary)',
  '--an-tool-border-color': 'var(--nim-border)',
  '--an-tool-color': 'var(--nim-text)',
  '--an-tool-color-muted': 'var(--nim-text-muted)',
  '--an-code-background': 'var(--nim-code-bg)',
  '--an-code-color': 'var(--nim-code-text)',
  '--an-code-foreground': 'var(--nim-code-text)',
  '--an-error-color': 'var(--nim-error)',
  '--an-diff-added-bg': 'var(--nim-diff-add-bg)',
  '--an-diff-added-border': 'var(--nim-diff-add-border)',
  '--an-diff-added-text': 'var(--nim-success)',
  '--an-diff-removed-bg': 'var(--nim-diff-remove-bg)',
  '--an-diff-removed-border': 'var(--nim-diff-remove-border)',
  '--an-diff-removed-text': 'var(--nim-error)',
};

const themeAliases = {
  '--color-an-background': 'var(--an-background)',
  '--radius-an-message': 'var(--an-message-border-radius)',
  '--radius-an-message-inner': 'calc(var(--an-message-border-radius) - var(--an-message-radius-inner-offset))',
  '--radius-an-input-border-radius': 'var(--an-input-border-radius)',
  '--radius-an-tool-border-radius': 'var(--an-tool-border-radius)',
  '--spacing-an-context-padding': 'var(--an-context-padding)',
  '--spacing-an-user-message-x': '14px',
  '--spacing-an-user-message-y': '10px',
  '--max-width-an': 'var(--an-max-width)',
};

function parseScalar(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseSimpleYaml(yaml) {
  const root = {};
  const stack = [{ indent: -1, value: root }];

  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;

    const indent = line.match(/^ */)[0].length;
    const match = line.trim().match(/^([^:]+):(.*)$/);
    if (!match) continue;

    const key = match[1].trim();
    const rawValue = match[2];

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }

    const parent = stack[stack.length - 1].value;
    if (!rawValue.trim()) {
      const child = {};
      parent[key] = child;
      stack.push({ indent, value: child });
    } else {
      parent[key] = parseScalar(rawValue);
    }
  }

  return root;
}

function frontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) {
    throw new Error('DESIGN.md must start with YAML frontmatter delimited by ---');
  }
  return parseSimpleYaml(match[1]);
}

function requireObject(value, name) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Expected ${name} to be an object in DESIGN.md frontmatter`);
  }
  return value;
}

function requireToken(source, key, name) {
  const value = source[key];
  if (!value) {
    throw new Error(`DESIGN.md missing ${name}`);
  }
  return value;
}

function emitVar(lines, name, value) {
  lines.push(`  ${name}: ${value};`);
}

function renderCss(design) {
  const rounded = requireObject(design.rounded, 'rounded');
  const spacing = requireObject(design.spacing, 'spacing');
  const motion = requireObject(design.motion, 'motion');
  const typography = requireObject(design.typography, 'typography');
  const monoCode = requireObject(typography['mono-code'], 'typography.mono-code');

  const lines = [
    '/*',
    ' * Generated from forks/nimbalyst/DESIGN.md.',
    ' * Agent Elements-compatible aliases for the existing Nimbalyst --nim-* theme contract.',
    ' * Do not edit by hand; run:',
    ' *   node scripts/generate-agent-elements-theme-aliases.cjs',
    ' */',
    '',
    ':root {',
  ];

  for (const [name, value] of Object.entries(nimAliases)) {
    emitVar(lines, name, value);
  }

  emitVar(lines, '--an-border-radius', requireToken(rounded, 'agent-base', 'rounded.agent-base'));
  emitVar(lines, '--an-message-border-radius', 'var(--an-border-radius)');
  emitVar(lines, '--an-input-border-radius', 'var(--an-border-radius)');
  emitVar(lines, '--an-tool-border-radius', requireToken(rounded, 'agent-tool', 'rounded.agent-tool'));
  emitVar(lines, '--an-message-radius-inner-offset', '4px');
  emitVar(lines, '--an-message-radius-inner', 'calc(var(--an-message-border-radius) - var(--an-message-radius-inner-offset))');
  emitVar(lines, '--an-radius-xs', requireToken(rounded, 'xs', 'rounded.xs'));
  emitVar(lines, '--an-radius-sm', requireToken(rounded, 'sm', 'rounded.sm'));
  emitVar(lines, '--an-radius-md', requireToken(rounded, 'md', 'rounded.md'));
  emitVar(lines, '--an-radius-lg', requireToken(rounded, 'lg', 'rounded.lg'));
  emitVar(lines, '--an-small-border-radius', requireToken(rounded, 'sm', 'rounded.sm'));
  emitVar(lines, '--an-max-width', '420px');
  emitVar(lines, '--an-mono-font', requireToken(monoCode, 'fontFamily', 'typography.mono-code.fontFamily'));

  for (const [name, value] of Object.entries(spacing)) {
    emitVar(lines, `--an-spacing-${name}`, value);
  }
  emitVar(lines, '--an-context-padding', 'var(--an-spacing-md)');
  emitVar(lines, '--an-user-message-x', 'var(--an-spacing-xl)');
  emitVar(lines, '--an-user-message-y', 'var(--an-spacing-md)');
  emitVar(lines, '--an-motion-duration-fast', requireToken(motion, 'duration-fast', 'motion.duration-fast'));
  emitVar(lines, '--an-motion-duration-entry', requireToken(motion, 'duration-entry', 'motion.duration-entry'));
  emitVar(lines, '--an-motion-duration-emphasis', requireToken(motion, 'duration-emphasis', 'motion.duration-emphasis'));
  emitVar(lines, '--an-motion-duration-pulse', requireToken(motion, 'duration-pulse', 'motion.duration-pulse'));
  emitVar(lines, '--an-motion-stagger-row', requireToken(motion, 'stagger-row', 'motion.stagger-row'));
  emitVar(lines, '--an-motion-stagger-item', requireToken(motion, 'stagger-item', 'motion.stagger-item'));
  emitVar(lines, '--an-motion-ease-out', requireToken(motion, 'ease-out', 'motion.ease-out'));
  emitVar(lines, '--an-motion-ease-pulse', requireToken(motion, 'ease-pulse', 'motion.ease-pulse'));
  emitVar(lines, '--an-shimmer-duration', requireToken(motion, 'shimmer-duration', 'motion.shimmer-duration'));

  for (const [name, value] of Object.entries(themeAliases)) {
    emitVar(lines, name, value);
  }

  lines.push('}');

  return `${lines.join('\n')}\n`;
}

const design = frontmatter(fs.readFileSync(designPath, 'utf8'));
const css = renderCss(design);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, css);

console.log(JSON.stringify({
  output: path.relative(process.cwd(), outputPath),
  variables: [...css.matchAll(/--[a-zA-Z0-9_-]+\s*:/g)].length,
}, null, 2));
