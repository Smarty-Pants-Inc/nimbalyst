import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(packageRoot, '../..');
const previewScript = path.join(packageRoot, 'scripts/agent-elements-preview.mjs');
const defaultArtifactDir = path.join(repoRoot, 'output/design-lab/agent-elements-running-app');

const argv = process.argv.slice(2);
const args = new Set(argv);

function valueAfter(name) {
  const index = argv.indexOf(name);
  if (index === -1) return undefined;
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`${name} requires a value`);
  }
  return value;
}

function usage() {
  console.log([
    'Smarty Code Design Lab',
    '',
    'Usage:',
    '  npm run design-lab --workspace packages/electron',
    '  npm run design-lab:smoke --workspace packages/electron',
    '  npm run design-lab:capture --workspace packages/electron',
    '  npm run design-lab --workspace packages/electron -- --capture --artifact-dir output/design-lab/custom-run',
    '  npm run design-lab --workspace packages/electron -- --proxy-rehearsal --artifact-dir output/design-review-bundle/proxy-designer-rehearsal',
    '  npm run design-lab --workspace packages/electron -- --impeccable-live-rehearsal --artifact-dir output/design-review-bundle/impeccable-live-design-lab-rehearsal',
    '',
    'Default mode opens the isolated running-app design lab with seeded Agent Elements states.',
    'Smoke mode verifies the seeded running-app states and exits.',
    'Capture mode writes screenshots, a short motion video, and a manifest for human review and agent proof gates.',
    'Proxy rehearsal mode previews a source-equivalent visual/layout/motion patch in the running app and exits.',
    'Impeccable Live rehearsal mode injects Live into the built-renderer Design Lab, steers/picks/generates, previews no-HMR variants, and exits.',
    '',
    'The lab uses the built renderer output, an isolated temporary workspace, an isolated user data dir,',
    'and NIMBALYST_NO_FOCUS=1 so automated captures do not steal foreground focus.',
  ].join('\n'));
}

function previewArgs() {
  const next = [];

  if (args.has('--smoke')) {
    next.push('--smoke');
  }

  if (args.has('--capture')) {
    next.push('--capture-artifacts');
  }

  if (args.has('--proxy-rehearsal')) {
    next.push('--proxy-rehearsal');
  }

  if (args.has('--impeccable-live-rehearsal')) {
    next.push('--impeccable-live-rehearsal');
  }

  if (args.has('--keep-data')) {
    next.push('--keep-data');
  }

  if (args.has('--verbose')) {
    next.push('--verbose');
  }

  if (args.has('--capture') || args.has('--proxy-rehearsal') || args.has('--impeccable-live-rehearsal')) {
    next.push('--artifact-dir', path.resolve(repoRoot, valueAfter('--artifact-dir') ?? defaultArtifactDir));
  } else if (argv.includes('--artifact-dir')) {
    next.push('--artifact-dir', path.resolve(repoRoot, valueAfter('--artifact-dir')));
  }

  return next;
}

async function main() {
  if (args.has('--help') || args.has('-h')) {
    usage();
    return;
  }

  const child = spawn(process.execPath, [previewScript, ...previewArgs()], {
    cwd: repoRoot,
    env: process.env,
    stdio: 'inherit',
  });

  await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Design Lab exited with ${signal ?? `code ${code ?? 'unknown'}`}`));
    });
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
