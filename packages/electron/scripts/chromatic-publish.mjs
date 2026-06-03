#!/usr/bin/env node

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const tokenReference = 'op://Smarty Dev/dev-env/Smarty Pants/CHROMATIC_PROJECT_TOKEN';
const packageRoot = process.cwd();
const workspaceRoot = resolve(packageRoot, '..', '..');

function readToken() {
  if (process.env.CHROMATIC_PROJECT_TOKEN?.trim()) {
    return process.env.CHROMATIC_PROJECT_TOKEN.trim();
  }

  const tokenResult = spawnSync('op', ['read', tokenReference], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (tokenResult.status !== 0) {
    process.stderr.write(tokenResult.stderr || 'Unable to read CHROMATIC_PROJECT_TOKEN from 1Password.\n');
    process.exit(tokenResult.status ?? 1);
  }

  const token = tokenResult.stdout.trim();
  if (!token) {
    process.stderr.write('1Password returned an empty CHROMATIC_PROJECT_TOKEN.\n');
    process.exit(1);
  }
  return token;
}

const token = readToken();
const binName = process.platform === 'win32' ? 'chromatic.cmd' : 'chromatic';
const chromaticBinCandidates = [
  resolve(packageRoot, 'node_modules', '.bin', binName),
  resolve(workspaceRoot, 'node_modules', '.bin', binName),
];
const chromaticBin = chromaticBinCandidates.find((candidate) => existsSync(candidate));

if (!chromaticBin) {
  process.stderr.write(`Chromatic binary not found. Checked:\n${chromaticBinCandidates.join('\n')}\n`);
  process.exit(1);
}

const userArgs = process.argv.slice(2);
const hasStorybookInput = userArgs.some((arg) => (
  arg === '--storybook-build-dir'
  || arg.startsWith('--storybook-build-dir=')
  || arg === '--build-command'
  || arg.startsWith('--build-command=')
  || arg === '--build-script-name'
  || arg.startsWith('--build-script-name=')
));
const branchName = process.env.CHROMATIC_BRANCH_NAME
  || process.env.GITHUB_HEAD_REF
  || process.env.GITHUB_REF_NAME
  || 'paulbettner/design-iteration';
const repositorySlug = process.env.CHROMATIC_REPOSITORY_SLUG
  || 'Smarty-Pants-Inc/smarty-code';

const args = [
  '--repository-slug',
  repositorySlug,
  '--branch-name',
  branchName,
  '--storybook-base-dir',
  'packages/electron',
  '--storybook-config-dir',
  'packages/electron/.storybook',
  ...(
    hasStorybookInput
      ? []
      : [
          '--build-command',
          'npm run build-storybook --workspace packages/electron',
          '--output-dir',
          'packages/electron/storybook-static',
        ]
  ),
  ...userArgs,
];

const child = spawn(chromaticBin, args, {
  cwd: workspaceRoot,
  env: {
    ...process.env,
    CHROMATIC_PROJECT_TOKEN: token,
  },
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
