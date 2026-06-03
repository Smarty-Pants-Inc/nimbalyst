import { chromium } from '@playwright/test';
import { createTwoFilesPatch } from 'diff';
import { spawn, spawnSync } from 'child_process';
import crypto from 'crypto';
import electron from 'electron';
import fs from 'fs/promises';
import http from 'http';
import net from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(packageRoot, '../..');
const wrapperRoot = path.resolve(repoRoot, '../..');
const electronMain = path.join(packageRoot, 'out/main/index.js');
const rendererRoot = path.join(packageRoot, 'out/renderer');
const rendererIndex = path.join(rendererRoot, 'index.html');
const agentElementsPrimitivesSource = path.join(repoRoot, 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css');
const impeccableSkillDir = path.join(wrapperRoot, '.agents/skills/impeccable');
const liveServerScript = path.join(impeccableSkillDir, 'scripts/live-server.mjs');
const livePollScript = path.join(impeccableSkillDir, 'scripts/live-poll.mjs');
const liveStatusScript = path.join(impeccableSkillDir, 'scripts/live-status.mjs');
const liveCompleteScript = path.join(impeccableSkillDir, 'scripts/live-complete.mjs');

const argv = process.argv.slice(2);
const args = new Set(argv);
const smokeMode = args.has('--smoke');
const captureArtifactsMode = args.has('--capture-artifacts');
const proxyRehearsalMode = args.has('--proxy-rehearsal');
const impeccableLiveRehearsalMode = args.has('--impeccable-live-rehearsal');
const keepData = args.has('--keep-data');
const verbose = args.has('--verbose') || smokeMode || captureArtifactsMode || proxyRehearsalMode || impeccableLiveRehearsalMode;
const defaultArtifactDir = path.join(wrapperRoot, 'docs/agent-elements/visual-artifacts');
const artifactDir = path.resolve(valueAfter('--artifact-dir') ?? process.env.AGENT_ELEMENTS_PREVIEW_ARTIFACTS_DIR ?? defaultArtifactDir);
const wideCaptureFilesSidebarMinimumWidth = 1120;
const previewElectronLaunchTimeoutMs = 75_000;
const previewFirstWindowTimeoutMs = 45_000;
const previewAppReadyTimeoutMs = 60_000;
const previewToolRowsTimeoutMs = 20_000;
const previewAgentModeSwitchTimeoutMs = 30_000;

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
    'Agent Elements preview harness',
    '',
    'Usage:',
    '  npm run agent-elements:preview --prefix packages/electron',
    '  npm run agent-elements:preview --prefix packages/electron -- --smoke',
    '  npm run agent-elements:preview --prefix packages/electron -- --capture-artifacts',
    '  npm run agent-elements:preview --prefix packages/electron -- --capture-artifacts --artifact-dir ../../docs/agent-elements/visual-artifacts',
    '  npm run agent-elements:preview --prefix packages/electron -- --proxy-rehearsal --artifact-dir ../../output/design-review-bundle/proxy-designer-rehearsal',
    '  npm run agent-elements:preview --prefix packages/electron -- --impeccable-live-rehearsal --artifact-dir ../../output/design-review-bundle/impeccable-live-design-lab-rehearsal',
    '',
    'Default mode opens an isolated Electron preview window and keeps it running.',
    'Smoke mode seeds the same preview rows, verifies they render, then closes.',
    'Capture mode seeds the same preview rows, writes running-app screenshots, a short motion video, and a manifest, then closes.',
    'Proxy rehearsal mode makes a reversible source-equivalent visual/layout/motion edit and reflects it in the running Design Lab through a live style override.',
    'Impeccable Live rehearsal mode injects Live into the built-renderer Design Lab, steers/picks/generates, previews no-HMR variants, and closes.',
  ].join('\n'));
}

function log(message) {
  if (verbose) {
    console.log(`[agent-elements-preview] ${message}`);
  }
}

async function withTimeout(label, promise, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

if (args.has('--help') || args.has('-h')) {
  usage();
  process.exit(0);
}

async function assertBuiltAppExists() {
  const missing = [];
  for (const file of [electronMain, rendererIndex, path.join(packageRoot, 'out/worker.bundle.js')]) {
    try {
      await fs.access(file);
    } catch {
      missing.push(path.relative(repoRoot, file));
    }
  }

  if (missing.length > 0) {
    throw new Error([
      'Built Electron artifacts are missing:',
      ...missing.map((file) => `  - ${file}`),
      '',
      'Run this first:',
      '  npm run build --prefix packages/electron',
    ].join('\n'));
  }
}

function contentTypeFor(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'text/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

async function startRendererServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const requestedPath = decodeURIComponent(url.pathname);
      const normalized = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, '');
      const candidate = path.join(rendererRoot, normalized === '/' ? 'index.html' : normalized);
      const relative = path.relative(rendererRoot, candidate);
      const safeCandidate = !relative.startsWith('..') && !path.isAbsolute(relative)
        ? candidate
        : rendererIndex;

      const stat = await fs.stat(safeCandidate).catch(() => null);
      const filePath = stat?.isFile() ? safeCandidate : rendererIndex;
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'content-type': contentTypeFor(filePath) });
      res.end(data);
    } catch (error) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(error instanceof Error ? error.message : String(error));
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Unable to determine renderer preview server address');
  }

  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

async function canBindPort(port) {
  const server = net.createServer();
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', resolve);
    });
    return true;
  } catch {
    return false;
  } finally {
    await new Promise((resolve) => {
      if (!server.listening) {
        resolve();
        return;
      }
      server.close(resolve);
    });
  }
}

async function getFreePort({ min = 9300, max = 65000, attempts = 80 } = {}) {
  const range = max - min + 1;
  const start = Math.floor(Math.random() * range);
  for (let offset = 0; offset < attempts; offset += 1) {
    const port = min + ((start + offset) % range);
    if (await canBindPort(port)) return port;
  }
  throw new Error(`Unable to allocate a free local port in ${min}-${max}`);
}

async function waitForCdpEndpoint(port, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for CDP endpoint on port ${port}: ${lastError?.message ?? 'unknown error'}`);
}

async function findMainAppPage(browser, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    for (const context of browser.contexts()) {
      for (const page of context.pages()) {
        const url = page.url();
        if (url.startsWith('devtools://') || url === 'about:blank') continue;
        return page;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for the main Electron window page');
}

async function waitForChildExit(child, timeoutMs = 5000) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function launchPreviewElectron({ launchArgs, env, cdpPort }) {
  const child = spawn(electron, launchArgs, {
    cwd: repoRoot,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (verbose) {
    child.stdout?.on('data', (chunk) => process.stdout.write(String(chunk)));
    child.stderr?.on('data', (chunk) => process.stderr.write(String(chunk)));
  }

  try {
    await waitForCdpEndpoint(cdpPort);
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${cdpPort}`);
    let mainPage;
    return {
      async firstWindow() {
        if (mainPage && !mainPage.isClosed()) return mainPage;
        mainPage = await findMainAppPage(browser);
        return mainPage;
      },
      async close() {
        await browser.close().catch(() => undefined);
        if (child.exitCode === null && child.signalCode === null) {
          child.kill('SIGTERM');
          await waitForChildExit(child, 10000);
        }
        if (child.exitCode === null && child.signalCode === null) {
          child.kill('SIGKILL');
          await waitForChildExit(child, 5000);
        }
      },
      onExit(callback) {
        child.once('exit', callback);
      },
    };
  } catch (error) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      await waitForChildExit(child);
    }
    throw error;
  }
}

async function createPreviewWorkspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nimbalyst-agent-elements-preview-'));
  await fs.mkdir(path.join(root, 'src', 'components'), { recursive: true });
  await fs.mkdir(path.join(root, 'packages', 'runtime', 'src', 'ui', 'AgentElements'), { recursive: true });
  await fs.mkdir(path.join(root, 'packages', 'electron', 'scripts'), { recursive: true });
  await fs.mkdir(path.join(root, 'docs'), { recursive: true });
  await fs.writeFile(path.join(root, 'README.md'), '# Agent Elements Preview\n\nSeed workspace for Smarty Code UI review.\n', 'utf8');
  await fs.writeFile(path.join(root, 'src', 'app.ts'), 'export const preview = "agent-elements";\n', 'utf8');
  await fs.writeFile(path.join(root, 'src', 'components', 'AgentPanel.tsx'), 'export function AgentPanel() { return null; }\n', 'utf8');
  await fs.writeFile(path.join(root, 'packages', 'runtime', 'src', 'ui', 'AgentElements', 'AgentElementsPrimitives.css'), '.agent-elements-preview { color: var(--an-tool-color); }\n', 'utf8');
  await fs.writeFile(path.join(root, 'packages', 'electron', 'scripts', 'agent-elements-preview.mjs'), 'export const harness = "agent-elements-preview";\n', 'utf8');
  await fs.writeFile(path.join(root, 'docs', 'design-iteration-workflow-ledger.md'), '# Design iteration workflow ledger\n', 'utf8');
  return root;
}

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function toolUseMessage(toolId, name, input) {
  return JSON.stringify({
    type: 'assistant',
    message: {
      id: `msg_${toolId}`,
      content: [{ type: 'tool_use', id: toolId, name, input }],
    },
  });
}

function toolResultMessage(toolId, result, options = {}) {
  return JSON.stringify({
    type: 'user',
    message: {
      role: 'user',
      content: [{
        type: 'tool_result',
        tool_use_id: toolId,
        content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result) }],
        ...(options.isError ? { is_error: true } : {}),
      }],
    },
  });
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function pngInfo(buffer) {
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature !== '89504e470d0a1a0a') {
    throw new Error('Captured artifact is not a PNG');
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

async function assertFfmpegAvailable() {
  await new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', ['-version'], {
      stdio: 'ignore',
    });
    child.once('error', () => reject(new Error('ffmpeg is required to capture Design Lab motion video proof.')));
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`ffmpeg -version exited with code ${code ?? 'unknown'}`));
    });
  });
}

async function runFfmpeg(args) {
  await new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, {
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    const stderr = [];
    child.stderr?.on('data', (chunk) => stderr.push(String(chunk)));
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`ffmpeg exited with code ${code ?? 'unknown'}: ${stderr.join('').trim()}`));
    });
  });
}

const appRailPopoverTargets = [
  {
    id: 'theme-toggle-menu',
    triggerSelector: '[data-testid="gutter-theme-button"]',
    popoverSelector: '[data-testid="agent-elements-theme-toggle-menu"]',
    expectedWidthIntent: 'floating-menu',
    expectedPaddingIntent: 'symmetric-inline',
    required: true,
  },
  {
    id: 'user-menu-popover',
    triggerSelector: '[data-testid="gutter-user-button"]',
    popoverSelector: '[data-testid="user-menu-popover"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'symmetric-inline',
    required: true,
  },
  {
    id: 'trust-indicator-menu',
    triggerSelector: '[data-testid="gutter-permissions-button"]',
    popoverSelector: '[data-testid="agent-elements-trust-indicator-menu"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'symmetric-inline',
    required: true,
  },
  {
    id: 'background-tasks-popover',
    triggerSelector: '[data-testid="gutter-background-tasks-button"]',
    popoverSelector: '[data-testid="background-tasks-popover"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'sectioned-symmetric',
    required: true,
  },
  {
    id: 'sync-status-menu',
    triggerSelector: '[data-testid="gutter-sync-button"]',
    popoverSelector: '[data-testid="agent-elements-sync-status-menu"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'symmetric-inline',
    required: false,
  },
  {
    id: 'claude-usage-popover',
    triggerSelector: '[data-testid="claude-usage-indicator"]',
    popoverSelector: '[data-testid="claude-usage-popover"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'sectioned-symmetric',
    required: false,
  },
  {
    id: 'codex-usage-popover',
    triggerSelector: '[data-testid="codex-usage-indicator"]',
    popoverSelector: '[data-testid="codex-usage-popover"]',
    expectedWidthIntent: 'floating-popover',
    expectedPaddingIntent: 'sectioned-symmetric',
    required: false,
  },
  {
    id: 'extension-dev-menu',
    triggerSelector: '[data-testid="agent-elements-extension-dev-button"]',
    popoverSelector: '[data-testid="agent-elements-extension-dev-menu"]',
    expectedWidthIntent: 'floating-menu',
    expectedPaddingIntent: 'symmetric-inline',
    required: false,
  },
];

function assistantTextMessage(text) {
  return JSON.stringify({
    type: 'assistant',
    message: {
      content: [{ type: 'text', text }],
    },
  });
}

async function waitForAppReady(page) {
  await page.waitForLoadState('domcontentloaded');
  await page.waitForSelector('.workspace-sidebar', { timeout: 15000 });
}

async function switchToAgentMode(page) {
  const agentMode = page.locator('.agent-mode');
  if (await agentMode.isVisible().catch(() => false)) return;
  await page.locator('[data-testid="agent-mode-button"]').click();
  await page.waitForSelector('.agent-mode', { timeout: 10000 });
  await page.waitForTimeout(500);
}

async function enableToolRows(page) {
  await page.evaluate(async () => {
    const settings = await window.electronAPI.aiGetSettings();
    await window.electronAPI.aiSaveSettings({ ...settings, showToolCalls: true });
  });
}

async function invokeTestHandler(page, channel, payload) {
  const result = await page.evaluate(
    async ({ channel: ipcChannel, payload: ipcPayload }) => window.electronAPI.invoke(ipcChannel, ipcPayload),
    { channel, payload },
  );
  if (!result?.success) {
    throw new Error(`${channel} failed: ${result?.error ?? 'unknown error'}`);
  }
  return result;
}

async function invokeIpc(page, channel, ...args) {
  const result = await page.evaluate(
    async ({ channel: ipcChannel, args: ipcArgs }) => window.electronAPI.invoke(ipcChannel, ...ipcArgs),
    { channel, args },
  );
  if (!result?.success) {
    throw new Error(`${channel} failed: ${result?.error ?? 'unknown error'}`);
  }
  return result;
}

async function createSession(page, workspacePath) {
  const id = uuid();
  await invokeTestHandler(page, 'test:insert-session', {
    id,
    workspaceId: workspacePath,
    title: 'Agent Elements Preview',
    provider: 'claude-code',
    model: 'claude-code:opus-1m',
  });
  return id;
}

async function insertMessage(page, sessionId, direction, content, source = 'claude-code') {
  await invokeTestHandler(page, 'test:insert-message', {
    sessionId,
    direction,
    content,
    source,
  });
}

async function addEditedFileLink(page, sessionId, workspacePath, relativePath, metadata) {
  const absolutePath = path.join(workspacePath, relativePath);
  await invokeIpc(page, 'session-files:add-link', sessionId, workspacePath, absolutePath, 'edited', metadata);
}

async function seedPreviewFileEdits(page, sessionId, workspacePath) {
  await addEditedFileLink(page, sessionId, workspacePath, 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css', {
    operation: 'edit',
    linesAdded: 18,
    linesRemoved: 6,
  });
  await addEditedFileLink(page, sessionId, workspacePath, 'packages/electron/scripts/agent-elements-preview.mjs', {
    operation: 'edit',
    linesAdded: 9,
    linesRemoved: 2,
  });
  await addEditedFileLink(page, sessionId, workspacePath, 'docs/design-iteration-workflow-ledger.md', {
    operation: 'edit',
    linesAdded: 7,
    linesRemoved: 0,
  });
}

async function seedPreviewTranscript(page, workspacePath) {
  const sessionId = await createSession(page, workspacePath);
  await insertMessage(page, sessionId, 'input', JSON.stringify({
    prompt: 'Show me the current Agent Elements redesign surfaces.',
    options: {},
  }));
  await insertMessage(page, sessionId, 'output', assistantTextMessage(
    'This preview session is seeded with representative tool cards, structured results, progress states, and error states so the in-progress redesign can be reviewed in a running app.'
  ));

  const runningSearch = `preview_running_search_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(runningSearch, 'Grep', {
    pattern: 'AgentElementsPreview',
    path: 'src',
  }));

  const search = `preview_search_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(search, 'Grep', {
    pattern: 'AgentPanel',
    path: 'src',
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(search, {
    matches: [{
      path: 'src/components/AgentPanel.tsx',
      line: 1,
      text: 'export function AgentPanel() { return null; }',
    }],
  }));

  const emptySearch = `preview_empty_search_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(emptySearch, 'Grep', {
    pattern: 'MissingPreviewComponent',
    path: 'src',
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(emptySearch, { matches: [] }));

  const errorRead = `preview_error_read_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(errorRead, 'Read', {
    file_path: 'src/missing.ts',
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(errorRead, {
    error: 'File not found',
    status: 'error',
  }, { isError: true }));

  const bash = `preview_bash_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(bash, 'Bash', {
    command: 'npm run typecheck --workspace @nimbalyst/runtime',
    description: 'Run runtime typecheck',
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(bash, 'typecheck passed\n0 errors'));

  const mcp = `preview_mcp_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(mcp, 'mcp__github__list_issues', {
    query: 'is:issue is:open label:agent-elements',
    limit: 2,
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(mcp, {
    rows: [
      { title: 'Replace raw JSON todo output', status: 'closed' },
      { title: 'Add first-class MCP result cards', status: 'in review' },
    ],
  }));

  const generic = `preview_generic_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(generic, 'workspace_summary', {
    includeFiles: true,
    includeProofs: true,
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(generic, {
    rows: [
      { title: 'Transcript rows', status: 'left aligned' },
      { title: 'Raw payloads', status: 'debug-only' },
    ],
  }));

  const tracker = `preview_tracker_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(tracker, 'tracker_update', {
    id: 'NIM-UX-42',
    status: 'in-review',
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(tracker, {
    id: 'NIM-UX-42',
    title: 'Agent Elements transcript renderer',
    type: 'task',
    status: 'in-review',
    priority: 'high',
    tags: ['agent-elements', 'preview'],
    changes: [
      { field: 'status', before: 'in-progress', after: 'in-review' },
    ],
  }));

  const superLoop = `preview_super_loop_${Date.now()}`;
  await insertMessage(page, sessionId, 'output', toolUseMessage(superLoop, 'super_loop_progress_update', {
    phase: 'validating',
    status: 'completed',
    completionSignal: true,
    currentIteration: 3,
    blockers: [],
    learnings: [{
      iteration: 3,
      summary: 'Preview harness should be an official milestone artifact.',
      filesChanged: ['packages/electron/scripts/agent-elements-preview.mjs'],
    }],
  }));
  await insertMessage(page, sessionId, 'input', toolResultMessage(superLoop, 'Recorded Super Loop progress update'));
  await seedPreviewFileEdits(page, sessionId, workspacePath);

  return sessionId;
}

async function selectSeededSession(page, sessionId) {
  const sessionItem = page.locator(`#session-list-item-${sessionId}`);
  await sessionItem.waitFor({ state: 'visible', timeout: 10000 });
  await sessionItem.click();
  await page.waitForSelector('.rich-transcript-view', { timeout: 10000 });
}

async function smokeCheck(page) {
  const checks = [
    ['search cards', '[data-testid="agent-elements-search-tool-card"]'],
    ['MCP card', '[data-testid="agent-elements-mcp-tool-card"]'],
    ['generic card', '[data-testid="agent-elements-generic-tool-card"]'],
    ['bash shell', '[data-testid="rich-transcript-agent-elements-bash-shell"]'],
    ['Super Loop progress card', '[data-testid="agent-elements-super-loop-progress-card"]'],
    ['left-aligned rows', '[data-testid="agent-elements-transcript-row"][data-agent-align="left"]'],
  ];
  for (const [label, selector] of checks) {
    await page.waitForSelector(selector, { timeout: 10000 });
    const count = await page.locator(selector).count();
    if (count < 1) throw new Error(`Preview smoke check did not render ${label}`);
  }
  await page.waitForFunction(() => {
    const fileRows = document.querySelectorAll('[data-testid="files-edited-file-row"]').length;
    const transcriptCollapsed = document
      .querySelector('.agent-transcript-panel')
      ?.getAttribute('data-files-sidebar-collapsed') === 'true';
    const workstreamAutoCollapsed = document
      .querySelector('[data-testid="agent-elements-agent-workstream-panel"]')
      ?.getAttribute('data-sidebar-auto-collapsed') === 'true';
    return fileRows > 0 || transcriptCollapsed || workstreamAutoCollapsed;
  }, null, { timeout: 10000 });

  const filesEditedState = await page.evaluate(() => {
    const fileRows = document.querySelectorAll('[data-testid="files-edited-file-row"]').length;
    const transcriptCollapsed = document
      .querySelector('.agent-transcript-panel')
      ?.getAttribute('data-files-sidebar-collapsed') === 'true';
    const workstreamAutoCollapsed = document
      .querySelector('[data-testid="agent-elements-agent-workstream-panel"]')
      ?.getAttribute('data-sidebar-auto-collapsed') === 'true';
    return {
      fileRows,
      transcriptCollapsed,
      workstreamAutoCollapsed,
    };
  });
  if (
    filesEditedState.fileRows < 1 &&
    !filesEditedState.transcriptCollapsed &&
    !filesEditedState.workstreamAutoCollapsed
  ) {
    throw new Error(`Preview smoke check did not render Files Edited rows: ${JSON.stringify(filesEditedState)}`);
  }
}

async function focusCaptureTarget(page, capture) {
  if (!capture.focusSelector) return null;

  const preFocus = await page.evaluate(({ selector, label }) => {
    const target = document.querySelector(selector);
    if (!target) {
      return {
        found: false,
        selector,
        label,
      };
    }
    target.scrollIntoView({ block: 'center', inline: 'nearest' });
    return {
      found: true,
      selector,
      label,
    };
  }, {
    selector: capture.focusSelector,
    label: capture.focusLabel ?? capture.id,
  });

  if (!preFocus.found) {
    throw new Error(`Capture ${capture.id} could not find focus target: ${capture.focusSelector}`);
  }

  await page.waitForTimeout(180);

  const geometry = await page.evaluate(({ selector, label }) => {
    const target = document.querySelector(selector);
    const composer = document.querySelector('[data-testid="agent-elements-ai-input"]');
    if (!target) {
      return {
        found: false,
        selector,
        label,
      };
    }

    const rect = target.getBoundingClientRect();
    const composerRect = composer?.getBoundingClientRect() ?? null;
    const viewportBottom = window.innerHeight;
    const visibleBottom = composerRect ? Math.min(composerRect.top, viewportBottom) : viewportBottom;
    const clearBottomPx = Math.round(visibleBottom - rect.bottom);
    const clearTopPx = Math.round(rect.top);
    const visible = rect.width > 0 && rect.height > 0 && clearTopPx >= 0 && clearBottomPx >= 8;

    return {
      found: true,
      selector,
      label,
      visible,
      clearTopPx,
      clearBottomPx,
      targetRect: {
        top: Math.round(rect.top),
        right: Math.round(rect.right),
        bottom: Math.round(rect.bottom),
        left: Math.round(rect.left),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      composerRect: composerRect ? {
        top: Math.round(composerRect.top),
        right: Math.round(composerRect.right),
        bottom: Math.round(composerRect.bottom),
        left: Math.round(composerRect.left),
        width: Math.round(composerRect.width),
        height: Math.round(composerRect.height),
      } : null,
    };
  }, {
    selector: capture.focusSelector,
    label: capture.focusLabel ?? capture.id,
  });

  if (!geometry.found || !geometry.visible) {
    throw new Error(`Capture ${capture.id} focus target is not clear of the composer: ${JSON.stringify(geometry)}`);
  }

  return geometry;
}

async function applyPreviewTheme(page, theme) {
  await page.evaluate((nextTheme) => {
    window.electronAPI.send('set-theme', nextTheme, nextTheme === 'dark');
  }, theme);
  await page.waitForFunction(
    (nextTheme) => document.documentElement.getAttribute('data-theme') === nextTheme,
    theme,
    { timeout: 5000 },
  );
  await page.waitForTimeout(250);
}

async function previewDomSummary(page) {
  return page.evaluate(() => {
    const isVisible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    };

    const toPxNumber = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const wideDesktopParentMinWidth = 760;
    const wideDesktopMinRightGutter = 24;

    const bridgeEntries = Array.from(document.querySelectorAll('.agent-elements-live-bridge'))
      .filter(isVisible)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const parentRect = element.parentElement?.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        const component = element.getAttribute('data-component') ?? '';
        const marginLeft = toPxNumber(style.marginLeft);
        const marginRight = toPxNumber(style.marginRight);
        const leftGutter = parentRect ? rect.left - parentRect.left : 0;
        const rightGutter = parentRect ? parentRect.right - rect.right : 0;
        const gutterDeltaError = Math.abs((leftGutter - rightGutter) - (marginLeft - marginRight));
        return {
          component,
          widthMode: element.getAttribute('data-agent-elements-width'),
          paddingMode: element.getAttribute('data-agent-elements-padding'),
          width: rect.width,
          parentWidth: parentRect?.width ?? 0,
          parentFillRatio: parentRect && parentRect.width > 0 ? rect.width / parentRect.width : 0,
          leftGutter,
          rightGutter,
          marginLeft,
          marginRight,
          gutterDeltaError,
          wideDesktopRailTouch: element.getAttribute('data-agent-elements-width') === 'wide' &&
            (parentRect?.width ?? 0) >= wideDesktopParentMinWidth &&
            (parentRect ? parentRect.right - rect.right : 0) < wideDesktopMinRightGutter,
          wideLeftEdgeDrift: element.getAttribute('data-agent-elements-width') === 'wide' &&
            (parentRect?.width ?? 0) >= wideDesktopParentMinWidth &&
            Math.abs((parentRect ? rect.left - parentRect.left : 0) - marginLeft) > 1,
          overflowsParent: parentRect
            ? rect.left < parentRect.left - 0.5 || rect.right > parentRect.right + 0.5
            : false,
          cardLikeEvent: component !== 'rich-transcript-agent-elements-message-bridge' &&
            component !== 'rich-transcript-agent-elements-thinking-bridge',
        };
      });
    const fullBridgeWidths = bridgeEntries
      .filter((entry) => entry.widthMode === 'full')
      .map((entry) => entry.width);
    const wideBridgeWidths = bridgeEntries
      .filter((entry) => entry.widthMode === 'wide')
      .map((entry) => entry.width);
    const contentBridgeWidths = bridgeEntries
      .filter((entry) => entry.widthMode === 'content')
      .map((entry) => entry.width);
    const wideDesktopBridgeEntries = bridgeEntries.filter((entry) =>
      entry.widthMode === 'wide' && entry.parentWidth >= wideDesktopParentMinWidth
    );
    const cardLikeBridgeEntries = bridgeEntries.filter((entry) => entry.cardLikeEvent);
    const cardLikeBridgeWidths = cardLikeBridgeEntries.map((entry) => Math.round(entry.width));
    const distinctCardLikeBridgeWidths = [...new Set(cardLikeBridgeWidths)];

    const cardPaddingSelectors = [
      '.agent-elements-tool-card',
      '.agent-elements-bash-tool-card[data-bash-state="collapsed"]',
      '.agent-elements-plan-header',
      '.agent-elements-plan-body',
      '.agent-elements-plan-footer',
      '.agent-elements-error-message-shell',
      '.agent-elements-generic-shell',
      '.agent-elements-extension-shell',
      '.agent-elements-edit-header-button',
      '.agent-elements-search-header',
      '.agent-elements-edit-summary',
      '.agent-elements-search-empty',
      '.agent-elements-edit-approval',
      '.agent-elements-search-results',
      '.agent-elements-framework-row',
      '.agent-elements-thinking-content',
      '.agent-elements-mcp-body',
      '.agent-elements-question-copy',
      '.agent-elements-question-inputs',
      '.agent-elements-question-options-display',
      '.agent-elements-question-history',
      '.agent-elements-subagent-list',
      '.agent-elements-stream-heading',
      '.agent-elements-state-toggle',
      '.agent-elements-progress-updates',
      '.agent-elements-lifecycle-events',
      '.agent-elements-turn-summary-warnings',
      '.agent-elements-error-actions',
      '.agent-elements-state-key-list',
      '.agent-elements-turn-summary-metrics',
      '.agent-elements-progress-empty',
      '.agent-elements-error-message',
      '.agent-elements-error-detail',
    ];

    const cardPaddingEntries = Array.from(document.querySelectorAll(cardPaddingSelectors.join(',')))
      .filter(isVisible)
      .map((element) => {
        const style = window.getComputedStyle(element);
        const paddingLeft = toPxNumber(style.paddingLeft);
        const paddingRight = toPxNumber(style.paddingRight);
        return {
          className: element.getAttribute('class') ?? '',
          testId: element.getAttribute('data-testid') ?? '',
          paddingLeft,
          paddingRight,
          asymmetric: Math.abs(paddingLeft - paddingRight) > 0.5,
        };
      });
    const inlinePaddings = cardPaddingEntries.flatMap((entry) => [entry.paddingLeft, entry.paddingRight]);
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const explicitFullRailWidthIntents = new Set(['full-rail', 'page-section', 'app-shell']);
    const cardRootEntries = Array.from(document.querySelectorAll('.agent-elements-tool-card'))
      .filter(isVisible)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const parentRect = element.parentElement?.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        const className = element.getAttribute('class') ?? '';
        const classList = Array.from(element.classList);
        const semanticClass = classList.find((classToken) =>
          classToken.startsWith('agent-elements-') && classToken !== 'agent-elements-tool-card'
        ) ?? classList.find((classToken) => classToken !== 'agent-elements-tool-card') ?? '';
        const paddingLeft = toPxNumber(style.paddingLeft);
        const paddingRight = toPxNumber(style.paddingRight);
        const widthIntent = element.getAttribute('data-agent-elements-card-width') ?? '';
        const paddingIntent = element.getAttribute('data-agent-elements-card-padding') ?? '';
        const parentWidth = parentRect?.width ?? 0;
        const parentFillRatio = parentWidth > 0 ? rect.width / parentWidth : 0;
        const viewportFillRatio = viewportWidth > 0 ? rect.width / viewportWidth : 0;
        const visuallyFullRail = (
          parentWidth >= 760 &&
          parentFillRatio >= 0.96 &&
          rect.width >= 720
        ) || viewportFillRatio >= 0.92;
        return {
          semanticClass,
          className,
          testId: element.getAttribute('data-testid') ?? '',
          component: element.getAttribute('data-component') ?? '',
          widthIntent,
          paddingIntent,
          width: rect.width,
          parentWidth,
          parentFillRatio,
          viewportFillRatio,
          paddingLeft,
          paddingRight,
          asymmetric: Math.abs(paddingLeft - paddingRight) > 0.5,
          visuallyFullRail,
          unintentionalFullWidth: visuallyFullRail && !explicitFullRailWidthIntents.has(widthIntent),
        };
      });
    const floatingActions = document.querySelector('.agent-elements-floating-transcript-actions');
    const floatingActionsVisible = floatingActions ? isVisible(floatingActions) : false;
    const floatingActionsRect = floatingActionsVisible ? floatingActions.getBoundingClientRect() : null;
    const visibleCardRects = Array.from(document.querySelectorAll([
      '.agent-elements-live-bridge[data-agent-elements-width="wide"]',
      '.agent-elements-live-bridge[data-agent-elements-width="full"]',
      '.agent-elements-tool-card',
      '.agent-elements-plan-card',
      '.agent-elements-todo-list',
    ].join(',')))
      .filter(isVisible)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          element,
          className: element.getAttribute('class') ?? '',
          testId: element.getAttribute('data-testid') ?? '',
          component: element.getAttribute('data-component') ?? '',
          widthIntent: element.getAttribute('data-agent-elements-width') ??
            element.getAttribute('data-agent-elements-card-width') ?? '',
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        };
      });
    const hasPaintedCardAtOverlap = (element, overlapRect) => {
      const samplePoints = [
        [overlapRect.left + overlapRect.width / 2, overlapRect.top + overlapRect.height / 2],
        [overlapRect.left + Math.min(6, overlapRect.width / 2), overlapRect.top + overlapRect.height / 2],
        [overlapRect.right - Math.min(6, overlapRect.width / 2), overlapRect.top + overlapRect.height / 2],
      ];
      return samplePoints.some(([x, y]) =>
        document.elementsFromPoint(x, y).some((candidate) => candidate === element || element.contains(candidate))
      );
    };
    const overlapEntries = floatingActionsRect
      ? visibleCardRects
          .map((entry) => {
            const overlapWidth = Math.max(0, Math.min(floatingActionsRect.right, entry.right) - Math.max(floatingActionsRect.left, entry.left));
            const overlapHeight = Math.max(0, Math.min(floatingActionsRect.bottom, entry.bottom) - Math.max(floatingActionsRect.top, entry.top));
            const overlapRect = {
              top: Math.max(floatingActionsRect.top, entry.top),
              right: Math.min(floatingActionsRect.right, entry.right),
              bottom: Math.min(floatingActionsRect.bottom, entry.bottom),
              left: Math.max(floatingActionsRect.left, entry.left),
              width: overlapWidth,
              height: overlapHeight,
            };
            const paintedOverlap = overlapWidth > 1 && overlapHeight > 1 && hasPaintedCardAtOverlap(entry.element, overlapRect);
            const { element: _element, ...rest } = entry;
            return {
              ...rest,
              overlapWidth,
              overlapHeight,
              overlapArea: overlapWidth * overlapHeight,
              paintedOverlap,
            };
          })
          .filter((entry) => entry.paintedOverlap)
      : [];
    const transcriptPanelEntries = Array.from(document.querySelectorAll('.agent-transcript-panel'))
      .filter(isVisible)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const mainContent = Array.from(element.children)
          .find((child) => child instanceof HTMLElement && child.classList.contains('flex-1'));
        const mainContentRect = mainContent?.getBoundingClientRect();
        const filesSidebar = element.querySelector('[data-testid="agent-elements-files-edited-sidebar"]');
        const filesSidebarVisible = filesSidebar ? isVisible(filesSidebar) : false;
        return {
          width: rect.width,
          mainContentWidth: mainContentRect?.width ?? 0,
          filesSidebarVisible,
          filesSidebarCollapsed: element.getAttribute('data-files-sidebar-collapsed') === 'true',
        };
      });
    const compactTranscriptPanelEntries = transcriptPanelEntries.filter(() => viewportWidth <= 900);
    const summarizeCardRootEntry = (entry) => ({
      semanticClass: entry.semanticClass,
      testId: entry.testId,
      component: entry.component,
      widthIntent: entry.widthIntent,
      paddingIntent: entry.paddingIntent,
      width: Math.round(entry.width),
      parentWidth: Math.round(entry.parentWidth),
      parentFillRatio: Number(entry.parentFillRatio.toFixed(3)),
      viewportFillRatio: Number(entry.viewportFillRatio.toFixed(3)),
      paddingLeft: entry.paddingLeft,
      paddingRight: entry.paddingRight,
    });

    return {
      theme: document.documentElement.getAttribute('data-theme'),
      rowCount: document.querySelectorAll('[data-testid="agent-elements-transcript-row"][data-agent-align="left"]').length,
      searchCardCount: document.querySelectorAll('[data-testid="agent-elements-search-tool-card"]').length,
      mcpCardCount: document.querySelectorAll('[data-testid="agent-elements-mcp-tool-card"]').length,
      genericCardCount: document.querySelectorAll('[data-testid="agent-elements-generic-tool-card"]').length,
      bashCardCount: document.querySelectorAll('[data-testid="rich-transcript-agent-elements-bash-shell"]').length,
      trackerCardCount: document.querySelectorAll('[data-testid="agent-elements-tracker-tool-card"]').length,
      superLoopCardCount: document.querySelectorAll('[data-testid="agent-elements-super-loop-progress-card"]').length,
      bridgeWidthPolicy: {
        bridgeCount: bridgeEntries.length,
        fullCount: fullBridgeWidths.length,
        wideCount: wideBridgeWidths.length,
        contentCount: contentBridgeWidths.length,
        missingWidthCount: bridgeEntries.filter((entry) => entry.widthMode !== 'full' && entry.widthMode !== 'wide' && entry.widthMode !== 'content').length,
        missingPaddingCount: bridgeEntries.filter((entry) => entry.paddingMode !== 'aligned').length,
        fullCollapsedCount: fullBridgeWidths.filter((width) => width < 1).length,
        wideCollapsedCount: wideBridgeWidths.filter((width) => width < 1).length,
        contentCollapsedCount: contentBridgeWidths.filter((width) => width < 1).length,
        minFullWidth: fullBridgeWidths.length > 0 ? Math.min(...fullBridgeWidths) : 0,
        minWideWidth: wideBridgeWidths.length > 0 ? Math.min(...wideBridgeWidths) : 0,
        minContentWidth: contentBridgeWidths.length > 0 ? Math.min(...contentBridgeWidths) : 0,
        fullOverflowCount: bridgeEntries.filter((entry) => entry.widthMode === 'full' && entry.overflowsParent).length,
        wideOverflowCount: bridgeEntries.filter((entry) => entry.widthMode === 'wide' && entry.overflowsParent).length,
        fullGutterMismatchCount: bridgeEntries.filter((entry) =>
          entry.widthMode === 'full' && entry.gutterDeltaError > 1
        ).length,
        wideGutterMismatchCount: bridgeEntries.filter((entry) =>
          entry.widthMode === 'wide' && entry.gutterDeltaError > 1
        ).length,
        wideDesktopRailTouchCount: bridgeEntries.filter((entry) => entry.wideDesktopRailTouch).length,
        wideLeftEdgeDriftCount: bridgeEntries.filter((entry) => entry.wideLeftEdgeDrift).length,
        minWideRightGutter: wideDesktopBridgeEntries.length > 0
          ? Math.min(...wideDesktopBridgeEntries.map((entry) => entry.rightGutter))
          : 0,
        maxWideParentFillRatio: wideDesktopBridgeEntries.length > 0
          ? Math.max(...wideDesktopBridgeEntries.map((entry) => entry.parentFillRatio))
          : 0,
        wideLooksFullWidthCount: wideDesktopBridgeEntries.filter((entry) => entry.parentFillRatio > 0.88).length,
        maxFullGutterDeltaError: bridgeEntries
          .filter((entry) => entry.widthMode === 'full')
          .reduce((max, entry) => Math.max(max, entry.gutterDeltaError), 0),
        maxWideGutterDeltaError: bridgeEntries
          .filter((entry) => entry.widthMode === 'wide')
          .reduce((max, entry) => Math.max(max, entry.gutterDeltaError), 0),
      },
      eventCardWidthPolicy: {
        cardBridgeCount: cardLikeBridgeEntries.length,
        wideCardBridgeCount: cardLikeBridgeEntries.filter((entry) => entry.widthMode === 'wide').length,
        contentCardBridgeCount: cardLikeBridgeEntries.filter((entry) => entry.widthMode === 'content').length,
        fullCardBridgeCount: cardLikeBridgeEntries.filter((entry) => entry.widthMode === 'full').length,
        distinctVisibleWidthCount: distinctCardLikeBridgeWidths.length,
        minVisibleWidth: cardLikeBridgeWidths.length > 0 ? Math.min(...cardLikeBridgeWidths) : 0,
        maxVisibleWidth: cardLikeBridgeWidths.length > 0 ? Math.max(...cardLikeBridgeWidths) : 0,
        maxVisibleWidthDelta: cardLikeBridgeWidths.length > 0
          ? Math.max(...cardLikeBridgeWidths) - Math.min(...cardLikeBridgeWidths)
          : 0,
      },
      cardPaddingPolicy: {
        cardCount: cardPaddingEntries.length,
        asymmetricInlinePaddingCount: cardPaddingEntries.filter((entry) => entry.asymmetric).length,
        minInlinePadding: inlinePaddings.length > 0 ? Math.min(...inlinePaddings) : 0,
        maxInlinePadding: inlinePaddings.length > 0 ? Math.max(...inlinePaddings) : 0,
        zeroInlinePaddingSamples: cardPaddingEntries
          .filter((entry) => entry.paddingLeft < 1 || entry.paddingRight < 1)
          .slice(0, 8)
          .map(({ className, testId, paddingLeft, paddingRight }) => ({
            className,
            testId,
            paddingLeft,
            paddingRight,
          })),
      },
      cardRootPolicy: {
        cardCount: cardRootEntries.length,
        missingWidthIntentCount: cardRootEntries.filter((entry) => entry.widthIntent.length === 0).length,
        missingPaddingIntentCount: cardRootEntries.filter((entry) => entry.paddingIntent.length === 0).length,
        asymmetricInlinePaddingCount: cardRootEntries.filter((entry) => entry.asymmetric).length,
        unintentionalFullWidthCount: cardRootEntries.filter((entry) => entry.unintentionalFullWidth).length,
        widthIntentCounts: cardRootEntries.reduce((counts, entry) => {
          const key = entry.widthIntent || '(missing)';
          counts[key] = (counts[key] ?? 0) + 1;
          return counts;
        }, {}),
        paddingIntentCounts: cardRootEntries.reduce((counts, entry) => {
          const key = entry.paddingIntent || '(missing)';
          counts[key] = (counts[key] ?? 0) + 1;
          return counts;
        }, {}),
        missingWidthIntentSamples: cardRootEntries
          .filter((entry) => entry.widthIntent.length === 0)
          .slice(0, 8)
          .map(summarizeCardRootEntry),
        missingPaddingIntentSamples: cardRootEntries
          .filter((entry) => entry.paddingIntent.length === 0)
          .slice(0, 8)
          .map(summarizeCardRootEntry),
        asymmetricInlinePaddingSamples: cardRootEntries
          .filter((entry) => entry.asymmetric)
          .slice(0, 8)
          .map(summarizeCardRootEntry),
        unintentionalFullWidthSamples: cardRootEntries
          .filter((entry) => entry.unintentionalFullWidth)
          .slice(0, 8)
          .map(summarizeCardRootEntry),
      },
      appChromePolicy: {
        viewportWidth,
        transcriptPanelCount: transcriptPanelEntries.length,
        visibleFilesSidebarCount: transcriptPanelEntries.filter((entry) => entry.filesSidebarVisible).length,
        compactOpenFilesSidebarCount: compactTranscriptPanelEntries.filter((entry) =>
          entry.filesSidebarVisible && !entry.filesSidebarCollapsed
        ).length,
        compactNarrowContentCount: compactTranscriptPanelEntries.filter((entry) =>
          entry.mainContentWidth > 0 && entry.mainContentWidth < 520
        ).length,
        minTranscriptPanelWidth: transcriptPanelEntries.length > 0
          ? Math.round(Math.min(...transcriptPanelEntries.map((entry) => entry.width)))
          : 0,
        minTranscriptMainContentWidth: transcriptPanelEntries.length > 0
          ? Math.round(Math.min(...transcriptPanelEntries.map((entry) => entry.mainContentWidth)))
          : 0,
        compactSamples: compactTranscriptPanelEntries.slice(0, 4).map((entry) => ({
          width: Math.round(entry.width),
          mainContentWidth: Math.round(entry.mainContentWidth),
          filesSidebarVisible: entry.filesSidebarVisible,
          filesSidebarCollapsed: entry.filesSidebarCollapsed,
        })),
      },
      floatingActionPolicy: {
        actionVisible: floatingActionsVisible,
        checkedCardCount: visibleCardRects.length,
        overlappingCardCount: overlapEntries.length,
        actionRect: floatingActionsRect ? {
          top: Math.round(floatingActionsRect.top),
          right: Math.round(floatingActionsRect.right),
          bottom: Math.round(floatingActionsRect.bottom),
          left: Math.round(floatingActionsRect.left),
          width: Math.round(floatingActionsRect.width),
          height: Math.round(floatingActionsRect.height),
        } : null,
        overlappedSamples: overlapEntries.slice(0, 8).map((entry) => ({
          className: entry.className,
          testId: entry.testId,
          component: entry.component,
          widthIntent: entry.widthIntent,
          top: Math.round(entry.top),
          right: Math.round(entry.right),
          bottom: Math.round(entry.bottom),
          left: Math.round(entry.left),
          width: Math.round(entry.width),
          height: Math.round(entry.height),
          overlapWidth: Math.round(entry.overlapWidth),
          overlapHeight: Math.round(entry.overlapHeight),
          overlapArea: Math.round(entry.overlapArea),
        })),
      },
    };
  });
}

async function closeAppRailPopover(page) {
  await page.keyboard.press('Escape').catch(() => undefined);
  await page.waitForTimeout(100);
}

async function collectAppRailPopoverPolicy(page) {
  const entries = [];

  for (const target of appRailPopoverTargets) {
    await closeAppRailPopover(page);

    const trigger = page.locator(target.triggerSelector).first();
    const triggerCount = await trigger.count();
    if (triggerCount === 0) {
      entries.push({
        id: target.id,
        status: 'trigger-missing',
        required: target.required,
        triggerSelector: target.triggerSelector,
        popoverSelector: target.popoverSelector,
      });
      continue;
    }

    if (!(await trigger.isVisible().catch(() => false))) {
      entries.push({
        id: target.id,
        status: 'trigger-hidden',
        required: target.required,
        triggerSelector: target.triggerSelector,
        popoverSelector: target.popoverSelector,
      });
      continue;
    }

    try {
      await trigger.click();
      await page.waitForSelector(target.popoverSelector, { state: 'visible', timeout: 3000 });
      const entry = await page.evaluate((targetInfo) => {
        const toPxNumber = (value) => {
          const parsed = Number.parseFloat(value);
          return Number.isFinite(parsed) ? parsed : 0;
        };
        const isVisible = (node) => {
          const rect = node.getBoundingClientRect();
          const style = window.getComputedStyle(node);
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        };
        const element = Array.from(document.querySelectorAll(targetInfo.popoverSelector)).find(isVisible) ?? null;
        if (!element) {
          return {
            id: targetInfo.id,
            status: 'popover-missing',
            required: targetInfo.required,
            triggerSelector: targetInfo.triggerSelector,
            popoverSelector: targetInfo.popoverSelector,
          };
        }

        const rect = element.getBoundingClientRect();
        const parentRect = element.parentElement?.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
        const paddingLeft = toPxNumber(style.paddingLeft);
        const paddingRight = toPxNumber(style.paddingRight);
        const widthIntent = element.getAttribute('data-agent-elements-card-width') ?? '';
        const paddingIntent = element.getAttribute('data-agent-elements-card-padding') ?? '';
        const parentWidth = parentRect?.width ?? 0;
        const parentFillRatio = parentWidth > 0 ? rect.width / parentWidth : 0;
        const viewportFillRatio = viewportWidth > 0 ? rect.width / viewportWidth : 0;
        const visuallyFullRail = (
          parentWidth >= 760 &&
          parentFillRatio >= 0.96 &&
          rect.width >= 720
        ) || viewportFillRatio >= 0.92;
        const explicitFullRailWidthIntents = new Set(['full-rail', 'page-section', 'app-shell']);

        return {
          id: targetInfo.id,
          status: rect.width > 0 && rect.height > 0 ? 'checked' : 'collapsed',
          required: targetInfo.required,
          triggerSelector: targetInfo.triggerSelector,
          popoverSelector: targetInfo.popoverSelector,
          widthIntent,
          paddingIntent,
          expectedWidthIntent: targetInfo.expectedWidthIntent,
          expectedPaddingIntent: targetInfo.expectedPaddingIntent,
          width: rect.width,
          height: rect.height,
          parentWidth,
          parentFillRatio,
          viewportFillRatio,
          paddingLeft,
          paddingRight,
          asymmetric: Math.abs(paddingLeft - paddingRight) > 0.5,
          missingWidthIntent: widthIntent.length === 0,
          missingPaddingIntent: paddingIntent.length === 0,
          unexpectedWidthIntent: Boolean(targetInfo.expectedWidthIntent) && widthIntent !== targetInfo.expectedWidthIntent,
          unexpectedPaddingIntent: Boolean(targetInfo.expectedPaddingIntent) && paddingIntent !== targetInfo.expectedPaddingIntent,
          visuallyFullRail,
          unintentionalFullWidth: visuallyFullRail && !explicitFullRailWidthIntents.has(widthIntent),
        };
      }, target);

      entries.push(entry);
    } catch (error) {
      entries.push({
        id: target.id,
        status: 'popover-timeout',
        required: target.required,
        triggerSelector: target.triggerSelector,
        popoverSelector: target.popoverSelector,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  await closeAppRailPopover(page);

  const checkedEntries = entries.filter((entry) => entry.status === 'checked');
  const summarizeEntry = (entry) => ({
    id: entry.id,
    status: entry.status,
    required: entry.required,
    widthIntent: entry.widthIntent ?? '',
    paddingIntent: entry.paddingIntent ?? '',
    expectedWidthIntent: entry.expectedWidthIntent ?? '',
    expectedPaddingIntent: entry.expectedPaddingIntent ?? '',
    width: Math.round(entry.width ?? 0),
    height: Math.round(entry.height ?? 0),
    parentWidth: Math.round(entry.parentWidth ?? 0),
    parentFillRatio: Number((entry.parentFillRatio ?? 0).toFixed(3)),
    viewportFillRatio: Number((entry.viewportFillRatio ?? 0).toFixed(3)),
    paddingLeft: entry.paddingLeft ?? 0,
    paddingRight: entry.paddingRight ?? 0,
  });

  return {
    targetCount: entries.length,
    checkedCount: checkedEntries.length,
    requiredCount: entries.filter((entry) => entry.required).length,
    requiredMissingCount: entries.filter((entry) => entry.required && entry.status !== 'checked').length,
    missingWidthIntentCount: checkedEntries.filter((entry) => entry.missingWidthIntent).length,
    missingPaddingIntentCount: checkedEntries.filter((entry) => entry.missingPaddingIntent).length,
    unexpectedWidthIntentCount: checkedEntries.filter((entry) => entry.unexpectedWidthIntent).length,
    unexpectedPaddingIntentCount: checkedEntries.filter((entry) => entry.unexpectedPaddingIntent).length,
    asymmetricInlinePaddingCount: checkedEntries.filter((entry) => entry.asymmetric).length,
    unintentionalFullWidthCount: checkedEntries.filter((entry) => entry.unintentionalFullWidth).length,
    widthIntentCounts: checkedEntries.reduce((counts, entry) => {
      const key = entry.widthIntent || '(missing)';
      counts[key] = (counts[key] ?? 0) + 1;
      return counts;
    }, {}),
    paddingIntentCounts: checkedEntries.reduce((counts, entry) => {
      const key = entry.paddingIntent || '(missing)';
      counts[key] = (counts[key] ?? 0) + 1;
      return counts;
    }, {}),
    missingWidthIntentSamples: checkedEntries.filter((entry) => entry.missingWidthIntent).slice(0, 8).map(summarizeEntry),
    missingPaddingIntentSamples: checkedEntries.filter((entry) => entry.missingPaddingIntent).slice(0, 8).map(summarizeEntry),
    unexpectedWidthIntentSamples: checkedEntries.filter((entry) => entry.unexpectedWidthIntent).slice(0, 8).map(summarizeEntry),
    unexpectedPaddingIntentSamples: checkedEntries.filter((entry) => entry.unexpectedPaddingIntent).slice(0, 8).map(summarizeEntry),
    asymmetricInlinePaddingSamples: checkedEntries.filter((entry) => entry.asymmetric).slice(0, 8).map(summarizeEntry),
    unintentionalFullWidthSamples: checkedEntries.filter((entry) => entry.unintentionalFullWidth).slice(0, 8).map(summarizeEntry),
    entries: entries.map((entry) => entry.status === 'checked'
      ? summarizeEntry({ ...entry, status: entry.status })
      : {
          id: entry.id,
          status: entry.status,
          required: entry.required,
          triggerSelector: entry.triggerSelector,
          popoverSelector: entry.popoverSelector,
          error: entry.error,
        }),
  };
}

async function advanceMotionFrame(page, index, frameCount) {
  const scrollMotion = await page.evaluate(({ frameIndex, totalFrames }) => {
    const selectors = [
      '.rich-transcript-view',
      '.agent-mode',
      '[data-testid="agent-panel"]',
      'main',
    ];
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const maxScroll = element.scrollHeight - element.clientHeight;
      if (maxScroll <= 12) continue;
      const travel = Math.min(maxScroll, 260);
      element.scrollTop = Math.round((travel * frameIndex) / Math.max(1, totalFrames - 1));
      return {
        method: 'progressive-scroll',
        selector,
        scrollTop: element.scrollTop,
        travel,
      };
    }
    return {
      method: 'static-fallback',
      selector: '',
      scrollTop: 0,
      travel: 0,
    };
  }, { frameIndex: index, totalFrames: frameCount });
  if (scrollMotion.method === 'progressive-scroll') {
    return scrollMotion;
  }

  const hoverSelectors = [
    '[data-testid="agent-elements-search-tool-card"]',
    '[data-testid="agent-elements-mcp-tool-card"]',
    '[data-testid="agent-elements-generic-tool-card"]',
    '[data-testid="rich-transcript-agent-elements-bash-shell"]',
    '[data-testid="agent-elements-super-loop-progress-card"]',
    '[data-testid="agent-elements-transcript-row"]',
  ];
  for (const selector of hoverSelectors) {
    const locator = page.locator(selector).first();
    const box = await locator.boundingBox().catch(() => null);
    if (!box || box.width < 2 || box.height < 2) continue;
    const x = box.x + Math.max(4, Math.min(box.width - 4, 4 + ((box.width - 8) * index) / Math.max(1, frameCount - 1)));
    const y = box.y + Math.max(4, Math.min(box.height - 4, box.height / 2));
    await page.mouse.move(x, y, { steps: 3 });
    if (index % 4 === 0) {
      await page.keyboard.press('Tab').catch(() => undefined);
    }
    return {
      method: 'hover-focus-sweep',
      selector,
      scrollTop: 0,
      travel: Math.round(box.width),
    };
  }

  await page.keyboard.press('Tab').catch(() => undefined);
  return {
    method: 'focus-step',
    selector: '',
    scrollTop: 0,
    travel: 0,
  };
}

async function capturePreviewArtifacts(page, sessionId, workspacePath) {
  await fs.mkdir(artifactDir, { recursive: true });
  const captures = [
    {
      id: 'live-preview-agent-mode-dark',
      fileName: 'live-preview-agent-mode-dark.png',
      theme: 'dark',
      motion: 'normal',
      viewport: { width: 1440, height: 1000 },
    },
    {
      id: 'live-preview-agent-mode-light',
      fileName: 'live-preview-agent-mode-light.png',
      theme: 'light',
      motion: 'normal',
      viewport: { width: 1440, height: 1000 },
    },
    {
      id: 'live-preview-agent-mode-compact',
      fileName: 'live-preview-agent-mode-compact.png',
      theme: 'dark',
      motion: 'normal',
      viewport: { width: 900, height: 1000 },
      focusSelector: '[data-testid="agent-elements-super-loop-progress-card"]',
      focusLabel: 'Super Loop progress card',
    },
    {
      id: 'live-preview-agent-mode-reduced-motion',
      fileName: 'live-preview-agent-mode-reduced-motion.png',
      theme: 'dark',
      motion: 'reduced',
      viewport: { width: 1440, height: 1000 },
    },
  ];

  const rendered = [];
  for (const capture of captures) {
    log(`capturing ${capture.id}`);
    await page.setViewportSize(capture.viewport);
    await page.emulateMedia({ reducedMotion: capture.motion === 'reduced' ? 'reduce' : 'no-preference' });
    await applyPreviewTheme(page, capture.theme);
    await smokeCheck(page);
    if (capture.viewport.width >= wideCaptureFilesSidebarMinimumWidth) {
      await page.waitForSelector('[data-testid="files-edited-file-row"]', { timeout: 10000 });
    }
    const focus = await focusCaptureTarget(page, capture);
    const summary = await previewDomSummary(page);
    if (
      capture.id === 'live-preview-agent-mode-compact' &&
      (
        (summary.appChromePolicy?.compactOpenFilesSidebarCount ?? 0) > 0 ||
        (summary.appChromePolicy?.compactNarrowContentCount ?? 0) > 0
      )
    ) {
      throw new Error(`Compact capture app chrome is crowding the transcript surface: ${JSON.stringify(summary.appChromePolicy)}`);
    }
    const outputPath = path.join(artifactDir, capture.fileName);
    const buffer = await page.screenshot({ path: outputPath, fullPage: false });
    const info = pngInfo(buffer);
    rendered.push({
      ...capture,
      path: path.relative(wrapperRoot, outputPath),
      bytes: buffer.length,
      sha256: sha256(buffer),
      purpose: 'human-review-running-app-layout-sanity-not-style-approval',
      sessionId,
      workspaceBasename: path.basename(workspacePath),
      domSummary: summary,
      image: info,
      focus,
    });
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await applyPreviewTheme(page, 'dark');
  await smokeCheck(page);
  const motionVideo = await captureMotionVideo(page, sessionId, workspacePath);
  const appRailPopoverPolicy = await collectAppRailPopoverPolicy(page);

  const manifest = {
    schemaVersion: 1,
    artifactKind: 'agent-elements-running-app-preview-pack',
    generatedAt: new Date().toISOString(),
    tasteAuthority: 'human',
    automatedUse: 'running-app-layout-sanity-and-progress-review-only',
    renderer: {
      url: process.env.ELECTRON_RENDERER_URL ?? null,
      main: path.relative(repoRoot, electronMain),
    },
    appRailPopoverPolicy,
    captures: rendered,
    motionVideo,
  };
  const manifestPath = path.join(artifactDir, 'live-preview-manifest.json');
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return {
    manifestPath,
    manifest: path.relative(wrapperRoot, manifestPath),
    captures: rendered,
    motionVideo,
  };
}

async function captureMotionVideo(page, sessionId, workspacePath) {
  await assertFfmpegAvailable();

  const frameCount = 18;
  const fps = 8;
  const viewport = { width: 1440, height: 1000 };
  const framesDir = path.join(artifactDir, 'live-preview-motion-frames');
  const outputPath = path.join(artifactDir, 'live-preview-agent-mode-motion.webm');
  await fs.rm(framesDir, { recursive: true, force: true }).catch(() => undefined);
  await fs.mkdir(framesDir, { recursive: true });

  try {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await applyPreviewTheme(page, 'dark');
    await smokeCheck(page);
    await page.waitForTimeout(250);

    const frameHashes = [];
    const frameMotion = [];
    for (let index = 0; index < frameCount; index += 1) {
      frameMotion.push(await advanceMotionFrame(page, index, frameCount));
      await page.waitForTimeout(40);
      const framePath = path.join(framesDir, `frame-${String(index).padStart(3, '0')}.png`);
      const buffer = await page.screenshot({ path: framePath, fullPage: false });
      frameHashes.push(sha256(buffer));
      await page.waitForTimeout(Math.round(1000 / fps));
    }

    const uniqueFrameCount = new Set(frameHashes).size;
    if (uniqueFrameCount < 2) {
      throw new Error('Motion video capture produced identical frames; no animated proof was captured.');
    }
    const activeMotion = frameMotion.find((entry) => entry.method !== 'static-fallback');

    await fs.rm(outputPath, { force: true }).catch(() => undefined);
    await runFfmpeg([
      '-y',
      '-framerate',
      String(fps),
      '-i',
      path.join(framesDir, 'frame-%03d.png'),
      '-an',
      '-c:v',
      'libvpx',
      '-deadline',
      'good',
      '-cpu-used',
      '4',
      '-b:v',
      '1M',
      '-pix_fmt',
      'yuv420p',
      outputPath,
    ]);

    const videoBuffer = await fs.readFile(outputPath);
    return {
      id: 'live-preview-agent-mode-motion',
      fileName: path.basename(outputPath),
      kind: 'video',
      path: path.relative(wrapperRoot, outputPath),
      bytes: videoBuffer.length,
      sha256: sha256(videoBuffer),
      dimensions: `${viewport.width}x${viewport.height}`,
      durationSeconds: Number((frameCount / fps).toFixed(3)),
      fps,
      frameCount,
      frameMotionMethod: activeMotion?.method ?? 'ambient-state-motion',
      frameMotionSelectors: [...new Set(frameMotion.map((entry) => entry.selector).filter(Boolean))],
      uniqueFrameCount,
      motion: 'normal',
      purpose: 'human-review-running-app-motion-proof-not-motion-approval',
      sessionId,
      theme: 'dark',
      viewport,
      workspaceBasename: path.basename(workspacePath),
    };
  } finally {
    await fs.rm(framesDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

function editedAgentElementsPrimitivesCss(original) {
  let next = original;
  const replacements = [
    ['  --an-motion-duration-entry: 180ms;\n', '  --an-motion-duration-entry: 320ms;\n'],
    ['  --an-motion-duration-pulse: 1.2s;\n', '  --an-motion-duration-pulse: 2.4s;\n'],
    [
      `.agent-elements-live-bridge[data-agent-elements-width="wide"] {\n  width: min(100%, var(--agent-elements-wide-max-width));\n  margin-inline: auto;\n}`,
      `.agent-elements-live-bridge[data-agent-elements-width="wide"] {\n  width: min(100%, 38rem);\n  margin-inline: auto;\n}`,
    ],
  ];

  for (const [before, after] of replacements) {
    if (!next.includes(before)) {
      throw new Error(`Agent Elements primitives source did not contain expected proxy rehearsal target:\n${before}`);
    }
    next = next.replace(before, after);
  }

  const toolCardStart = next.indexOf('.agent-elements-tool-card {');
  if (toolCardStart === -1) {
    throw new Error('Agent Elements primitives source is missing .agent-elements-tool-card block.');
  }
  const toolCardEnd = next.indexOf('\n}', toolCardStart);
  if (toolCardEnd === -1) {
    throw new Error('Agent Elements primitives source has an unterminated .agent-elements-tool-card block.');
  }
  const toolCardBlock = next.slice(toolCardStart, toolCardEnd);
  const radiusLine = '  border-radius: var(--an-tool-border-radius);';
  if (!toolCardBlock.includes(radiusLine)) {
    throw new Error('Agent Elements primitives .agent-elements-tool-card block is missing the expected radius token line.');
  }
  return `${next.slice(0, toolCardStart)}${toolCardBlock.replace(radiusLine, '  border-radius: 4px;')}${next.slice(toolCardEnd)}`;
}

const proxyRehearsalOverrideCss = `
:root {
  --an-motion-duration-entry: 320ms !important;
  --an-motion-duration-pulse: 2.4s !important;
  --an-tool-border-radius: 4px !important;
}

.agent-elements-live-bridge[data-agent-elements-width="wide"] {
  width: min(100%, 38rem) !important;
}

.agent-elements-progress-update,
.agent-elements-lifecycle-event {
  animation-duration: 0.32s !important;
}

.agent-elements-tool-card[data-tool-status="running"] .agent-elements-tool-title::after {
  animation-duration: 2.4s !important;
}
`;

async function readDesignLabProxyMetrics(page) {
  return page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const firstWideBridge = document.querySelector('.agent-elements-live-bridge[data-agent-elements-width="wide"]');
    const firstToolCard = document.querySelector('.agent-elements-tool-card');
    const firstProgressUpdate = document.querySelector('[data-testid="agent-elements-progress-update"], .agent-elements-progress-update');
    const runningToolTitle = document.querySelector('.agent-elements-tool-card[data-tool-status="running"] .agent-elements-tool-title');
    const wideBridgeRect = firstWideBridge?.getBoundingClientRect();
    return {
      failedImages: Array.from(document.images).filter((image) => !image.complete || image.naturalWidth === 0).length,
      rowCount: document.querySelectorAll('[data-testid="agent-elements-transcript-row"][data-agent-align="left"]').length,
      searchCardCount: document.querySelectorAll('[data-testid="agent-elements-search-tool-card"]').length,
      rootEntryToken: rootStyle.getPropertyValue('--an-motion-duration-entry').trim(),
      rootPulseToken: rootStyle.getPropertyValue('--an-motion-duration-pulse').trim(),
      rootToolRadiusToken: rootStyle.getPropertyValue('--an-tool-border-radius').trim(),
      wideBridgeWidth: wideBridgeRect ? Math.round(wideBridgeRect.width) : null,
      wideBridgeComputedWidth: firstWideBridge ? getComputedStyle(firstWideBridge).width : null,
      wideBridgeAnimationDuration: firstWideBridge ? getComputedStyle(firstWideBridge).animationDuration : null,
      toolCardRadius: firstToolCard ? getComputedStyle(firstToolCard).borderRadius : null,
      progressAnimationDuration: firstProgressUpdate ? getComputedStyle(firstProgressUpdate).animationDuration : null,
      progressRadius: firstProgressUpdate ? getComputedStyle(firstProgressUpdate).borderRadius : null,
      runningPulseDuration: runningToolTitle ? getComputedStyle(runningToolTitle, '::after').animationDuration : null,
      title: document.title,
    };
  });
}

async function waitForDesignLabProxyEditedState(page) {
  try {
    await page.waitForFunction(() => {
      const timeMatches = (value, expectedSeconds) => {
        const trimmed = value.trim();
        const numeric = Number.parseFloat(trimmed);
        if (!Number.isFinite(numeric)) return false;
        const seconds = trimmed.endsWith('ms') ? numeric / 1000 : numeric;
        return Math.abs(seconds - expectedSeconds) <= 0.005;
      };
      const rootStyle = getComputedStyle(document.documentElement);
      const bridge = document.querySelector('.agent-elements-live-bridge[data-agent-elements-width="wide"]');
      const card = document.querySelector('.agent-elements-tool-card');
      const runningToolTitle = document.querySelector('.agent-elements-tool-card[data-tool-status="running"] .agent-elements-tool-title');
      if (!bridge || !card || !runningToolTitle) return false;
      return timeMatches(rootStyle.getPropertyValue('--an-motion-duration-entry'), 0.32)
        && timeMatches(rootStyle.getPropertyValue('--an-motion-duration-pulse'), 2.4)
        && getComputedStyle(card).borderRadius === '4px'
        && timeMatches(getComputedStyle(bridge).animationDuration, 0.32)
        && timeMatches(getComputedStyle(runningToolTitle, '::after').animationDuration, 2.4)
        && bridge.getBoundingClientRect().width <= 620;
    }, undefined, { timeout: 5000, polling: 50 });
  } catch (error) {
    const metrics = await readDesignLabProxyMetrics(page).catch((metricsError) => ({ error: metricsError.message }));
    throw new Error(`Design Lab proxy edited state did not reflect expected metrics: ${JSON.stringify(metrics, null, 2)}\n${error.message}`);
  }
}

async function waitForDesignLabProxyRestoredState(page) {
  try {
    await page.waitForFunction(() => {
      const timeMatches = (value, expectedSeconds) => {
        const trimmed = value.trim();
        const numeric = Number.parseFloat(trimmed);
        if (!Number.isFinite(numeric)) return false;
        const seconds = trimmed.endsWith('ms') ? numeric / 1000 : numeric;
        return Math.abs(seconds - expectedSeconds) <= 0.005;
      };
      const rootStyle = getComputedStyle(document.documentElement);
      const bridge = document.querySelector('.agent-elements-live-bridge[data-agent-elements-width="wide"]');
      const card = document.querySelector('.agent-elements-tool-card');
      const runningToolTitle = document.querySelector('.agent-elements-tool-card[data-tool-status="running"] .agent-elements-tool-title');
      if (!bridge || !card || !runningToolTitle) return false;
      return timeMatches(rootStyle.getPropertyValue('--an-motion-duration-entry'), 0.18)
        && timeMatches(rootStyle.getPropertyValue('--an-motion-duration-pulse'), 1.2)
        && getComputedStyle(card).borderRadius === '10px'
        && timeMatches(getComputedStyle(bridge).animationDuration, 0.18)
        && timeMatches(getComputedStyle(runningToolTitle, '::after').animationDuration, 1.2)
        && bridge.getBoundingClientRect().width >= 680;
    }, undefined, { timeout: 5000, polling: 50 });
  } catch (error) {
    const metrics = await readDesignLabProxyMetrics(page).catch((metricsError) => ({ error: metricsError.message }));
    throw new Error(`Design Lab proxy restored state did not reflect expected metrics: ${JSON.stringify(metrics, null, 2)}\n${error.message}`);
  }
}

function latencyClass(ms) {
  if (ms < 250) return 'instant';
  if (ms < 1000) return 'sub-second';
  if (ms < 1500) return 'near-real-time';
  if (ms < 5000) return 'seconds';
  return 'slow-seconds';
}

function slashPath(value) {
  return value.split(path.sep).join('/');
}

function wrapperRelative(filePath) {
  return slashPath(path.relative(wrapperRoot, filePath));
}

function repoRelative(filePath) {
  return slashPath(path.relative(repoRoot, filePath));
}

function runNodeScript(scriptPath, args = [], options = {}) {
  const cwd = options.cwd ?? repoRoot;
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...(options.env || {}) },
    maxBuffer: options.maxBuffer ?? 20 * 1024 * 1024,
    timeout: options.timeout ?? 60_000,
  });
  return {
    command: `node ${wrapperRelative(scriptPath)}${args.length ? ` ${args.join(' ')}` : ''}`,
    cwd: wrapperRelative(cwd),
    exitCode: result.status,
    signal: result.signal,
    stdout: String(result.stdout || '').trim(),
    stderr: String(result.stderr || '').trim(),
    error: result.error?.message,
  };
}

function requireCommandOk(result, label) {
  if (result.error || result.exitCode !== 0) {
    throw new Error(`${label} failed with exit ${result.exitCode ?? 'unknown'}${result.signal ? ` (${result.signal})` : ''}${result.error ? `: ${result.error}` : ''}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`);
  }
}

function parseJsonCommand(result, label) {
  try {
    return JSON.parse(result.stdout);
  } catch (error) {
    throw new Error(`${label} did not print JSON: ${error.message}\nstdout: ${result.stdout}\nstderr: ${result.stderr}`);
  }
}

async function assertImpeccableLiveScriptsExist() {
  for (const script of [liveServerScript, livePollScript, liveStatusScript, liveCompleteScript]) {
    try {
      await fs.access(script);
    } catch {
      throw new Error(`Missing Impeccable Live script: ${wrapperRelative(script)}`);
    }
  }
}

async function fetchLiveStatus(baseUrl, token) {
  const response = await fetch(`${baseUrl}/status?token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    throw new Error(`Live status returned HTTP ${response.status}`);
  }
  return response.json();
}

async function waitForLiveStatus(baseUrl, token, predicate, label, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  let lastStatus = null;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      lastStatus = await fetchLiveStatus(baseUrl, token);
      if (predicate(lastStatus)) return lastStatus;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out waiting for ${label}. Last status: ${JSON.stringify(lastStatus)}${lastError ? ` Last error: ${lastError.message}` : ''}`);
}

function compactText(value, limit = 220) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

async function injectImpeccableLiveScript(page, baseUrl) {
  await page.addScriptTag({ url: `${baseUrl}/live.js` });
  await page.waitForFunction(() => window.__IMPECCABLE_LIVE_INIT__ === true, null, { timeout: 10_000 });
  await page.locator('#impeccable-live-page-chat').waitFor({ state: 'attached', timeout: 10_000 });
}

async function readDesignLabLiveMetrics(page, sessionId = null) {
  return page.evaluate((activeSessionId) => {
    const visible = (element) => {
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
    };
    const wrapper = activeSessionId
      ? document.querySelector(`[data-impeccable-variants="${activeSessionId}"]`)
      : document.querySelector('[data-impeccable-variants]');
    const visibleVariant = wrapper
      ? Array.from(wrapper.querySelectorAll('[data-impeccable-variant]')).find((element) => (
        element.dataset.impeccableVariant !== 'original'
        && !element.hidden
        && element.style.display !== 'none'
        && visible(element)
      ))
      : null;
    const firstToolCard = document.querySelector('.agent-elements-tool-card');
    const firstToolCardRect = firstToolCard?.getBoundingClientRect();
    return {
      failedImages: Array.from(document.images).filter((image) => !image.complete || image.naturalWidth === 0).length,
      liveInitialized: window.__IMPECCABLE_LIVE_INIT__ === true,
      livePageChatAttached: !!document.querySelector('#impeccable-live-page-chat'),
      liveBarVisible: !!document.querySelector('#impeccable-live-bar'),
      rowCount: document.querySelectorAll('[data-testid="agent-elements-transcript-row"][data-agent-align="left"]').length,
      toolCardCount: document.querySelectorAll('.agent-elements-tool-card').length,
      firstToolCard: firstToolCard ? {
        className: typeof firstToolCard.className === 'string' ? firstToolCard.className : '',
        dataTestId: firstToolCard.getAttribute('data-testid') || '',
        dataToolStatus: firstToolCard.getAttribute('data-tool-status') || '',
        textSample: (firstToolCard.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
        boundingRect: firstToolCardRect ? {
          x: Math.round(firstToolCardRect.x),
          y: Math.round(firstToolCardRect.y),
          width: Math.round(firstToolCardRect.width),
          height: Math.round(firstToolCardRect.height),
        } : null,
      } : null,
      variantWrapperCount: document.querySelectorAll('[data-impeccable-variants]').length,
      activeSessionId: wrapper?.getAttribute('data-impeccable-variants') || null,
      visibleVariant: visibleVariant ? {
        id: visibleVariant.getAttribute('data-impeccable-variant'),
        textSample: (visibleVariant.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      } : null,
      bodyIncludesVariantOne: document.body.textContent?.includes('Built-renderer Live variant 1') || false,
      bodyIncludesVariantTwo: document.body.textContent?.includes('Built-renderer Live variant 2') || false,
      bodyTextSample: (document.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 240),
    };
  }, sessionId);
}

async function findDesignLabLivePickPoint(page) {
  const point = await page.evaluate(() => {
    const isVisible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width >= 40 && rect.height >= 30 && style.display !== 'none' && style.visibility !== 'hidden';
    };
    const candidates = Array.from(document.querySelectorAll('.agent-elements-tool-card'))
      .filter(isVisible);
    const target = candidates.find((element) => /Grep|Search|AgentPanel|Design review packet/i.test(element.textContent || '')) || candidates[0];
    if (!target) return null;
    target.scrollIntoView({ block: 'center', inline: 'center' });
    const rect = target.getBoundingClientRect();
    return {
      click: {
        x: Math.round(rect.left + Math.min(rect.width - 12, Math.max(12, rect.width * 0.42))),
        y: Math.round(rect.top + Math.min(rect.height - 12, Math.max(12, rect.height * 0.45))),
      },
      element: {
        tagName: target.tagName,
        className: typeof target.className === 'string' ? target.className : '',
        dataTestId: target.getAttribute('data-testid') || '',
        dataToolStatus: target.getAttribute('data-tool-status') || '',
        textSample: (target.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
        boundingRect: {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        },
      },
    };
  });
  if (!point) return null;
  await page.waitForTimeout(150);
  const hit = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      tagName: element.tagName,
      className: typeof element.className === 'string' ? element.className : '',
      dataTestId: element.getAttribute('data-testid') || '',
      textSample: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      boundingRect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
    };
  }, point.click);
  return { ...point, elementFromPoint: hit };
}

async function pickDesignLabElementThroughLiveUi(page, screenshotPath) {
  const pickPoint = await findDesignLabLivePickPoint(page);
  if (!pickPoint) {
    throw new Error('Could not find a Design Lab tool card for Impeccable Live browser picking.');
  }
  await page.locator('#impeccable-live-pick-toggle').click({ timeout: 5000 });
  try {
    await page.waitForFunction(() => document.querySelector('#impeccable-live-pick-toggle')?.dataset.active === 'true', null, { timeout: 5000 });
  } catch (error) {
    const diagnostics = await page.evaluate(() => {
      const button = document.querySelector('#impeccable-live-pick-toggle');
      const bar = document.querySelector('#impeccable-live-global-bar');
      return {
        buttonExists: !!button,
        buttonActive: button?.dataset.active || null,
        buttonText: (button?.textContent || '').replace(/\s+/g, ' ').trim(),
        buttonDisabled: button?.disabled === true,
        barExists: !!bar,
        barText: (bar?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      };
    }).catch((diagnosticError) => ({ diagnosticError: diagnosticError.message }));
    throw new Error(`Impeccable Live pick toggle did not activate: ${JSON.stringify(diagnostics)}\n${error.message}`);
  }
  await page.mouse.move(pickPoint.click.x, pickPoint.click.y, { steps: 8 });
  await page.evaluate(({ x, y }) => {
    document.dispatchEvent(new MouseEvent('mousemove', {
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
      view: window,
    }));
  }, pickPoint.click);
  try {
    await page.waitForFunction(() => {
      const highlight = document.querySelector('#impeccable-live-highlight');
      return !!highlight && highlight.style.display !== 'none' && highlight.style.opacity !== '0';
    }, null, { timeout: 5000 });
  } catch (error) {
    const diagnostics = await page.evaluate(({ x, y }) => {
      const highlight = document.querySelector('#impeccable-live-highlight');
      const button = document.querySelector('#impeccable-live-pick-toggle');
      const hit = document.elementFromPoint(x, y);
      const hitRect = hit?.getBoundingClientRect();
      return {
        buttonActive: button?.dataset.active || null,
        highlightExists: !!highlight,
        highlightDisplay: highlight?.style.display || null,
        highlightOpacity: highlight?.style.opacity || null,
        point: { x, y },
        hit: hit ? {
          tagName: hit.tagName,
          className: typeof hit.className === 'string' ? hit.className : '',
          dataTestId: hit.getAttribute('data-testid') || '',
          textSample: (hit.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
          boundingRect: hitRect ? {
            x: Math.round(hitRect.x),
            y: Math.round(hitRect.y),
            width: Math.round(hitRect.width),
            height: Math.round(hitRect.height),
          } : null,
        } : null,
      };
    }, pickPoint.click).catch((diagnosticError) => ({ diagnosticError: diagnosticError.message }));
    throw new Error(`Impeccable Live picker highlight did not appear: ${JSON.stringify({ pickPoint, diagnostics })}\n${error.message}`);
  }
  await page.mouse.click(pickPoint.click.x, pickPoint.click.y);
  await page.locator('#impeccable-live-bar').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#impeccable-live-input').waitFor({ state: 'visible', timeout: 5000 });
  const screenshotBuffer = await page.screenshot({ path: screenshotPath, fullPage: true });
  const configured = await page.evaluate(() => {
    const bar = document.querySelector('#impeccable-live-bar');
    const input = document.querySelector('#impeccable-live-input');
    const highlight = document.querySelector('#impeccable-live-highlight');
    const tooltip = document.querySelector('#impeccable-live-tooltip');
    return {
      barText: (bar?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      configureInputVisible: !!input,
      configureInputPlaceholder: input?.getAttribute('placeholder') || '',
      highlightVisible: !!highlight && highlight.style.display !== 'none' && highlight.style.opacity !== '0',
      pickToggleActive: document.querySelector('#impeccable-live-pick-toggle')?.dataset.active === 'true',
      tooltipText: (tooltip?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160),
    };
  });
  if (!configured.configureInputVisible || !configured.highlightVisible) {
    throw new Error(`Impeccable Live picker did not enter configure mode: ${JSON.stringify(configured)}`);
  }
  return {
    ...configured,
    click: pickPoint.click,
    targetElement: pickPoint.element,
    elementFromPoint: pickPoint.elementFromPoint,
    screenshot: wrapperRelative(screenshotPath),
    screenshotSha256: sha256(screenshotBuffer),
  };
}

async function readDesignLabLiveVariantTarget(page) {
  const target = await page.evaluate(() => {
    const element = document.querySelector('.agent-elements-tool-card');
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      tagName: element.tagName.toLowerCase(),
      className: typeof element.className === 'string' ? element.className : '',
      dataToolStatus: element.getAttribute('data-tool-status') || 'running',
      textSample: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      boundingRect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
    };
  });
  if (!target?.className) {
    throw new Error(`Could not read a usable Design Lab variant target: ${JSON.stringify(target)}`);
  }
  return target;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function writeDesignLabLiveVariantFixture({ fixturePath, sessionId, target }) {
  const tagName = target.tagName || 'div';
  const classAttr = escapeHtml(target.className);
  const statusAttr = escapeHtml(target.dataToolStatus || 'running');
  const originalText = escapeHtml(target.textSample || 'Design Lab original tool card');
  const originalFixture = [
    '<!doctype html>',
    '<html>',
    '<body>',
    `<!-- impeccable-variants-start ${sessionId} -->`,
    `<div data-impeccable-variants="${sessionId}" data-impeccable-variant-count="0">`,
    '  <div data-impeccable-variant="original">',
    `    <${tagName} class="${classAttr}" data-tool-status="${statusAttr}">`,
    `      <span>${originalText}</span>`,
    `    </${tagName}>`,
    '  </div>',
    '</div>',
    `<!-- impeccable-variants-end ${sessionId} -->`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
  const fixture = [
    '<!doctype html>',
    '<html>',
    '<body>',
    `<!-- impeccable-variants-start ${sessionId} -->`,
    `<div data-impeccable-variants="${sessionId}" data-impeccable-variant-count="2">`,
    '  <div data-impeccable-variant="original">',
    `    <${tagName} class="${classAttr}" data-tool-status="${statusAttr}">`,
    `      <span>${originalText}</span>`,
    `    </${tagName}>`,
    '  </div>',
    '  <div data-impeccable-variant="1">',
    `    <${tagName} class="${classAttr}" data-tool-status="${statusAttr}" data-design-lab-live-variant="one">`,
    '      <span>Built-renderer Live variant 1: quieter density, tighter spacing, source-fallback preview.</span>',
    `    </${tagName}>`,
    '  </div>',
    '  <div data-impeccable-variant="2">',
    `    <${tagName} class="${classAttr}" data-tool-status="${statusAttr}" data-design-lab-live-variant="two">`,
    '      <span>Built-renderer Live variant 2: sharper hierarchy, compact motion review target.</span>',
    `    </${tagName}>`,
    '  </div>',
    '</div>',
    `<!-- impeccable-variants-end ${sessionId} -->`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
  await fs.writeFile(fixturePath, fixture, 'utf8');
  return {
    path: wrapperRelative(fixturePath),
    sourcePathForLive: repoRelative(fixturePath),
    originalFixture,
    originalSha256: sha256(Buffer.from(originalFixture)),
    sha256: sha256(Buffer.from(fixture)),
    variantFixture: fixture,
  };
}

async function runDesignLabProxyRehearsal(page, sessionId, workspacePath) {
  await fs.mkdir(artifactDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await applyPreviewTheme(page, 'dark');
  await smokeCheck(page);

  const originalSource = await fs.readFile(agentElementsPrimitivesSource, 'utf8');
  const editedSource = editedAgentElementsPrimitivesCss(originalSource);
  let sourceEdited = false;
  let styleHandle = null;
  const startedAt = new Date().toISOString();
  const beforeScreenshotPath = path.join(artifactDir, 'design-lab-live-override-before.png');
  const afterScreenshotPath = path.join(artifactDir, 'design-lab-live-override-after.png');
  const restoredScreenshotPath = path.join(artifactDir, 'design-lab-live-override-restored.png');
  const sourcePatchDiffPath = path.join(artifactDir, 'design-lab-live-override-source-patch.diff');
  const proofPath = path.join(artifactDir, 'design-lab-live-override-rehearsal-smoke.json');

  try {
    const before = await readDesignLabProxyMetrics(page);
    const beforeBuffer = await page.screenshot({ path: beforeScreenshotPath, fullPage: false });

    const sourceWriteAt = Date.now();
    await fs.writeFile(agentElementsPrimitivesSource, editedSource, 'utf8');
    sourceEdited = true;
    styleHandle = await page.addStyleTag({
      content: proxyRehearsalOverrideCss,
    });
    await waitForDesignLabProxyEditedState(page);
    const editReflectedAt = Date.now();
    const after = await readDesignLabProxyMetrics(page);
    const afterBuffer = await page.screenshot({ path: afterScreenshotPath, fullPage: false });

    const restoreWriteAt = Date.now();
    await fs.writeFile(agentElementsPrimitivesSource, originalSource, 'utf8');
    sourceEdited = false;
    await styleHandle.evaluate((element) => element.remove());
    styleHandle = null;
    await waitForDesignLabProxyRestoredState(page);
    const restoreReflectedAt = Date.now();
    const restored = await readDesignLabProxyMetrics(page);
    const restoredBuffer = await page.screenshot({ path: restoredScreenshotPath, fullPage: false });

    const restoredSource = await fs.readFile(agentElementsPrimitivesSource, 'utf8');
    const sourceRestoredExactly = restoredSource === originalSource;
    const sourcePatchDiff = createTwoFilesPatch(
      path.relative(repoRoot, agentElementsPrimitivesSource),
      path.relative(repoRoot, agentElementsPrimitivesSource),
      originalSource,
      editedSource,
      'before Design Lab proxy rehearsal',
      'after Design Lab proxy rehearsal',
      { context: 3 },
    );
    await fs.writeFile(sourcePatchDiffPath, sourcePatchDiff, 'utf8');
    const sourcePatchDiffBuffer = Buffer.from(sourcePatchDiff);
    const proof = {
      schema: 'smarty-code.design-lab-live-override-rehearsal-smoke.v1',
      startedAt,
      completedAt: new Date().toISOString(),
      surface: {
        id: 'agent-elements-transcript-running-app',
        mode: 'built-renderer-design-lab',
        sessionId,
        workspaceBasename: path.basename(workspacePath),
      },
      sourceFile: path.relative(wrapperRoot, agentElementsPrimitivesSource),
      mode: 'built-renderer-design-lab-live-override-proxy-rehearsal',
      nonClaim: 'This proxy rehearsal records no Paul taste decision and no surface acceptance. It proves a source-equivalent visual/layout/motion patch can be previewed immediately in the isolated running-app Design Lab through a runtime style override. It does not prove compiled source HMR or a rebuilt app artifact.',
      measurements: {
        editReflectionMs: editReflectedAt - sourceWriteAt,
        editReflectionClass: latencyClass(editReflectedAt - sourceWriteAt),
        restoreReflectionMs: restoreReflectedAt - restoreWriteAt,
        restoreReflectionClass: latencyClass(restoreReflectedAt - restoreWriteAt),
      },
      before,
      after,
      restored,
      sourcePatch: {
        touchedSourceFile: true,
        reflectedByRuntimeOverride: true,
        compiledSourceReflection: false,
        diffArtifact: path.relative(wrapperRoot, sourcePatchDiffPath),
        sourceRestoredExactly,
        originalSha256: sha256(Buffer.from(originalSource)),
        editedSha256: sha256(Buffer.from(editedSource)),
      },
      artifacts: {
        beforeScreenshot: path.relative(wrapperRoot, beforeScreenshotPath),
        afterScreenshot: path.relative(wrapperRoot, afterScreenshotPath),
        restoredScreenshot: path.relative(wrapperRoot, restoredScreenshotPath),
        sourcePatchDiff: path.relative(wrapperRoot, sourcePatchDiffPath),
      },
      artifactSha256: {
        beforeScreenshot: sha256(beforeBuffer),
        afterScreenshot: sha256(afterBuffer),
        restoredScreenshot: sha256(restoredBuffer),
        sourcePatchDiff: sha256(sourcePatchDiffBuffer),
      },
      evidenceClassification: {
        proven: [
          'The isolated built-renderer Design Lab launches real running-app Agent Elements transcript surfaces.',
          'A reversible Agent Elements primitives source patch can be prepared and restored exactly.',
          'The exact source diff for the previewed visual/layout/motion patch is written as a review artifact.',
          'The same visual/layout/motion patch can be reflected in the already-running app without restarting Electron.',
          'Before, after, and restored running-app screenshots are captured from the functioning Design Lab surface.',
        ],
        notProven: [
          'Compiled source HMR in the Electron running app.',
          'A rebuilt renderer artifact containing the temporary source patch.',
          'Impeccable Live start/poll/steer/accept flow.',
          'Figma canvas roundtrip reflection.',
          'Paul taste acceptance.',
        ],
      },
      friction: [
        'This lane uses a runtime CSS override for near-real-time Design Lab preview because the built renderer has no source HMR.',
      ],
    };

    await fs.writeFile(proofPath, `${JSON.stringify(proof, null, 2)}\n`, 'utf8');
    return {
      proof,
      proofPath,
    };
  } finally {
    if (styleHandle) {
      await styleHandle.evaluate((element) => element.remove()).catch(() => undefined);
    }
    if (sourceEdited) {
      await fs.writeFile(agentElementsPrimitivesSource, originalSource, 'utf8').catch(() => undefined);
    }
  }
}

async function runDesignLabImpeccableLiveRehearsal(page, sessionId, workspacePath) {
  await fs.mkdir(artifactDir, { recursive: true });
  const artifactRelToRepo = path.relative(repoRoot, artifactDir);
  if (!artifactRelToRepo || artifactRelToRepo.startsWith('..') || path.isAbsolute(artifactRelToRepo)) {
    throw new Error(`Impeccable Live Design Lab rehearsal artifact dir must be inside the Nimbalyst repo so /source fallback can read fixtures: ${artifactDir}`);
  }
  await assertImpeccableLiveScriptsExist();

  const startedAt = new Date().toISOString();
  const proofPath = path.join(artifactDir, 'impeccable-live-design-lab-smoke.json');
  const loadedScreenshotPath = path.join(artifactDir, 'design-lab-live-loaded.png');
  const steerScreenshotPath = path.join(artifactDir, 'design-lab-live-steer.png');
  const pickerScreenshotPath = path.join(artifactDir, 'design-lab-live-browser-picker.png');
  const variantOneScreenshotPath = path.join(artifactDir, 'design-lab-live-variant-one.png');
  const variantTwoScreenshotPath = path.join(artifactDir, 'design-lab-live-variant-two.png');
  const fixturePath = path.join(artifactDir, 'design-lab-live-source-fixture.html');
  const generateSourcePatchDiffPath = path.join(artifactDir, 'design-lab-live-generate-source-patch.diff');
  const proof = {
    schema: 'smarty-code.impeccable-live-design-lab-smoke.v1',
    startedAt,
    completedAt: null,
    status: 'started',
    surface: {
      id: 'agent-elements-transcript-running-app',
      mode: 'built-renderer-design-lab',
      sessionId,
      workspaceBasename: path.basename(workspacePath),
    },
    commands: {},
    live: {},
    browser: {},
    steer: {},
    generate: {},
    sourceFallback: {},
    cleanup: {},
    artifacts: {
      proofJson: wrapperRelative(proofPath),
      loadedScreenshot: wrapperRelative(loadedScreenshotPath),
      steerScreenshot: wrapperRelative(steerScreenshotPath),
      browserPickerScreenshot: wrapperRelative(pickerScreenshotPath),
      variantOneScreenshot: wrapperRelative(variantOneScreenshotPath),
      variantTwoScreenshot: wrapperRelative(variantTwoScreenshotPath),
      sourceFixture: wrapperRelative(fixturePath),
      generateSourcePatchDiff: wrapperRelative(generateSourcePatchDiffPath),
    },
    limitations: [
      'This proof injects Impeccable Live into the isolated built-renderer Design Lab through Playwright, not through a compiled Electron source file.',
      'The reflected variants use Impeccable Live no-HMR source fallback against a proof fixture because the built renderer has no source HMR.',
      'This does not prove full Electron dev-server Live source HMR, production source accept rewrite, a live Paul design session, Figma Code Connect, or Paul taste/workflow acceptance.',
    ],
  };

  let liveStarted = false;
  let liveStartJson = null;
  let generatedSessionId = null;
  let generatedSessionCompleted = false;
  const writeProof = async () => {
    await fs.writeFile(proofPath, `${JSON.stringify(proof, null, 2)}\n`, 'utf8');
  };

  try {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await applyPreviewTheme(page, 'dark');
    await smokeCheck(page);

    const statusBefore = runNodeScript(liveStatusScript, [], { cwd: repoRoot });
    requireCommandOk(statusBefore, 'Impeccable Live status before start');
    proof.commands.statusBefore = statusBefore.command;
    const statusBeforeJson = parseJsonCommand(statusBefore, 'Impeccable Live status before start');
    if (statusBeforeJson.liveServer || (statusBeforeJson.activeSessions || []).length > 0) {
      throw new Error(`An Impeccable Live server/session is already active in ${repoRelative(repoRoot)}; refusing to disrupt it: ${JSON.stringify(statusBeforeJson)}`);
    }

    const liveStart = runNodeScript(liveServerScript, ['--background'], { cwd: repoRoot });
    requireCommandOk(liveStart, 'Impeccable Live server start');
    liveStartJson = parseJsonCommand(liveStart, 'Impeccable Live server start');
    if (!liveStartJson.port || !liveStartJson.token) {
      throw new Error(`Live server start returned an unusable payload: ${JSON.stringify({ ...liveStartJson, token: liveStartJson.token ? '[redacted]' : undefined })}`);
    }
    liveStarted = true;
    proof.commands.start = liveStart.command;
    proof.live = {
      port: liveStartJson.port,
      pid: liveStartJson.pid,
      tokenRedacted: true,
    };
    const baseUrl = `http://localhost:${liveStartJson.port}`;

    const injectStarted = Date.now();
    await injectImpeccableLiveScript(page, baseUrl);
    await waitForLiveStatus(baseUrl, liveStartJson.token, (status) => status.connectedClients >= 1, 'Design Lab Live browser SSE connection');
    const injectReflectedAt = Date.now();
    const loaded = await readDesignLabLiveMetrics(page);
    const loadedBuffer = await page.screenshot({ path: loadedScreenshotPath, fullPage: true });
    proof.live.injectedIntoBuiltRenderer = true;
    proof.live.browserConnected = true;
    proof.live.injectElapsedMs = injectReflectedAt - injectStarted;
    proof.live.injectReflectionClass = latencyClass(injectReflectedAt - injectStarted);
    proof.browser.loaded = loaded;

    const steerMessage = 'Proxy Design Lab smoke: verify Live Steer can read the built-renderer Agent Elements surface.';
    const steerStarted = Date.now();
    await page.evaluate((message) => {
      const input = document.querySelector('#impeccable-live-page-chat-input');
      if (!input) throw new Error('Live Steer input missing');
      input.value = message;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }));
    }, steerMessage);
    await waitForLiveStatus(baseUrl, liveStartJson.token, (status) => (
      status.pendingEvents || []
    ).some((event) => event.type === 'steer'), 'pending Design Lab Steer event');
    const steerPoll = runNodeScript(livePollScript, [], { cwd: repoRoot });
    requireCommandOk(steerPoll, 'Impeccable Live Steer poll');
    const steerEvent = parseJsonCommand(steerPoll, 'Impeccable Live Steer poll');
    if (steerEvent.type !== 'steer' || steerEvent.message !== steerMessage) {
      throw new Error(`Poll did not return the expected Design Lab Steer event: ${JSON.stringify(steerEvent)}`);
    }
    const steerReply = runNodeScript(livePollScript, ['--reply', steerEvent.id, 'steer_done', 'Design Lab Steer handled by proxy agent.'], { cwd: repoRoot });
    requireCommandOk(steerReply, 'Impeccable Live Steer reply');
    await page.waitForFunction(() => {
      const input = document.querySelector('#impeccable-live-page-chat-input');
      return input && input.disabled === false;
    }, null, { timeout: 5000 });
    const steerBuffer = await page.screenshot({ path: steerScreenshotPath, fullPage: true });
    const steerComplete = runNodeScript(liveCompleteScript, ['--id', steerEvent.id], { cwd: repoRoot });
    requireCommandOk(steerComplete, 'Impeccable Live Steer complete');
    proof.commands.steerPoll = steerPoll.command;
    proof.commands.steerReply = steerReply.command;
    proof.commands.steerComplete = steerComplete.command;
    proof.steer = {
      path: 'built-renderer-browser-ui-input-to-live-poll-to-steer-done',
      id: steerEvent.id,
      elapsedMs: Date.now() - steerStarted,
      reflectionClass: latencyClass(Date.now() - steerStarted),
      completed: parseJsonCommand(steerComplete, 'Impeccable Live Steer complete').ok === true,
    };

    const generateStarted = Date.now();
    const pickerProof = await pickDesignLabElementThroughLiveUi(page, pickerScreenshotPath);
    const generatePrompt = 'Proxy Design Lab smoke: create a quieter built-renderer tool card variant while preserving Smarty Code density.';
    await page.locator('#impeccable-live-input').fill(generatePrompt);
    await page.locator('#impeccable-live-input').press('Enter');
    await waitForLiveStatus(baseUrl, liveStartJson.token, (status) => (
      status.pendingEvents || []
    ).some((event) => event.type === 'generate'), 'pending Design Lab browser-picker generate event');
    const generatePoll = runNodeScript(livePollScript, [], { cwd: repoRoot });
    requireCommandOk(generatePoll, 'Impeccable Live generate poll');
    const generateEvent = parseJsonCommand(generatePoll, 'Impeccable Live generate poll');
    if (generateEvent.type !== 'generate') {
      throw new Error(`Poll did not return the expected Design Lab generate event: ${JSON.stringify(generateEvent)}`);
    }
    generatedSessionId = generateEvent.id;
    const eventElementText = compactText(generateEvent.element?.textContent, 260);
    if (!generatedSessionId || eventElementText.length < 4) {
      throw new Error(`Design Lab generate event did not include a usable selected element: ${JSON.stringify(generateEvent)}`);
    }
    proof.commands.generatePoll = generatePoll.command;
    proof.generate = {
      path: 'built-renderer-browser-picker-click-to-generate-to-poll',
      id: generatedSessionId,
      browserPicker: pickerProof,
      prompt: generatePrompt,
      event: {
        action: generateEvent.action,
        count: generateEvent.count,
        freeformPrompt: generateEvent.freeformPrompt,
        pageUrl: generateEvent.pageUrl,
        elementTagName: generateEvent.element?.tagName || null,
        elementClasses: generateEvent.element?.classes || [],
        elementTextSample: eventElementText,
        emittedByBrowserGo: true,
      },
    };

    const variantTarget = pickerProof.targetElement?.className
      ? {
        tagName: String(pickerProof.targetElement.tagName || 'div').toLowerCase(),
        className: pickerProof.targetElement.className,
        dataToolStatus: pickerProof.targetElement.dataToolStatus || 'running',
        textSample: pickerProof.targetElement.textSample,
        boundingRect: pickerProof.targetElement.boundingRect,
      }
      : await readDesignLabLiveVariantTarget(page);
    const fixture = await writeDesignLabLiveVariantFixture({
      fixturePath,
      sessionId: generatedSessionId,
      target: variantTarget,
    });
    const generateSourcePatchDiff = createTwoFilesPatch(
      `a/${fixture.sourcePathForLive}`,
      `b/${fixture.sourcePathForLive}`,
      fixture.originalFixture,
      fixture.variantFixture,
      'before Design Lab Live no-HMR source fallback',
      'after Design Lab Live no-HMR source fallback',
      { context: 6 },
    );
    for (const expectedSnippet of [
      `impeccable-variants-start ${generatedSessionId}`,
      'data-impeccable-variants',
      'Built-renderer Live variant 1',
      'Built-renderer Live variant 2',
    ]) {
      if (!generateSourcePatchDiff.includes(expectedSnippet)) {
        throw new Error(`Design Lab Live source fallback diff omitted expected snippet: ${expectedSnippet}`);
      }
    }
    await fs.writeFile(generateSourcePatchDiffPath, generateSourcePatchDiff, 'utf8');
    proof.sourceFallback.fixture = fixture;
    proof.sourceFallback.sourcePatch = {
      sourceFile: fixture.sourcePathForLive,
      diffArtifact: wrapperRelative(generateSourcePatchDiffPath),
      sourceRestoredExactly: true,
      sourceHmrUsed: false,
      expectedEdits: [
        `impeccable-variants-start ${generatedSessionId}`,
        'data-impeccable-variants',
        'Built-renderer Live variant 1',
        'Built-renderer Live variant 2',
      ],
      originalSha256: fixture.originalSha256,
      editedSha256: fixture.sha256,
    };
    proof.sourceFallback.variantTarget = variantTarget;

    const generateReply = runNodeScript(livePollScript, ['--reply', generatedSessionId, 'done', '--file', fixture.sourcePathForLive], { cwd: repoRoot });
    requireCommandOk(generateReply, 'Impeccable Live generate done reply');
    proof.commands.generateReply = generateReply.command;
    await page.waitForFunction((id) => {
      const wrapper = document.querySelector(`[data-impeccable-variants="${id}"]`);
      const visibleVariant = wrapper
        ? Array.from(wrapper.querySelectorAll('[data-impeccable-variant]')).find((element) => (
          element.dataset.impeccableVariant !== 'original'
          && !element.hidden
          && element.style.display !== 'none'
        ))
        : null;
      return !!visibleVariant && visibleVariant.textContent?.includes('Built-renderer Live variant 1');
    }, generatedSessionId, { timeout: 10_000 });
    const variantOneReflectedAt = Date.now();
    const variantOne = await readDesignLabLiveMetrics(page, generatedSessionId);
    const variantOneBuffer = await page.screenshot({ path: variantOneScreenshotPath, fullPage: true });

    await page.keyboard.press('ArrowRight');
    await page.waitForFunction((id) => {
      const wrapper = document.querySelector(`[data-impeccable-variants="${id}"]`);
      const visibleVariant = wrapper
        ? Array.from(wrapper.querySelectorAll('[data-impeccable-variant]')).find((element) => (
          element.dataset.impeccableVariant !== 'original'
          && !element.hidden
          && element.style.display !== 'none'
        ))
        : null;
      return !!visibleVariant && visibleVariant.textContent?.includes('Built-renderer Live variant 2');
    }, generatedSessionId, { timeout: 5000 });
    const variantTwo = await readDesignLabLiveMetrics(page, generatedSessionId);
    const variantTwoBuffer = await page.screenshot({ path: variantTwoScreenshotPath, fullPage: true });
    proof.sourceFallback = {
      ...proof.sourceFallback,
      path: 'live-poll-done-file-to-browser-source-endpoint-to-no-hmr-dom-injection',
      injectedIntoAlreadyRunningBuiltRenderer: true,
      sourceHmrUsed: false,
      elapsedMs: variantOneReflectedAt - generateStarted,
      reflectionClass: latencyClass(variantOneReflectedAt - generateStarted),
      variantOneTextObserved: variantOne.visibleVariant?.textSample?.includes('Built-renderer Live variant 1') === true,
      variantTwoTextObservedAfterCycle: variantTwo.visibleVariant?.textSample?.includes('Built-renderer Live variant 2') === true,
      variantOne,
      variantTwo,
    };

    const generateComplete = runNodeScript(liveCompleteScript, ['--id', generatedSessionId, '--discarded'], { cwd: repoRoot });
    requireCommandOk(generateComplete, 'Impeccable Live generate complete');
    proof.commands.generateComplete = generateComplete.command;
    proof.generate.completed = parseJsonCommand(generateComplete, 'Impeccable Live generate complete').ok === true;
    generatedSessionCompleted = true;

    const statusBeforeStop = runNodeScript(liveStatusScript, [], { cwd: repoRoot });
    requireCommandOk(statusBeforeStop, 'Impeccable Live status before stop');
    proof.cleanup.statusBeforeStop = parseJsonCommand(statusBeforeStop, 'Impeccable Live status before stop');
    const stop = runNodeScript(liveServerScript, ['stop', '--keep-inject'], { cwd: repoRoot });
    requireCommandOk(stop, 'Impeccable Live server stop');
    liveStarted = false;
    proof.commands.stop = stop.command;
    let statusAfter = runNodeScript(liveStatusScript, [], { cwd: repoRoot });
    requireCommandOk(statusAfter, 'Impeccable Live status after stop');
    let statusAfterJson = parseJsonCommand(statusAfter, 'Impeccable Live status after stop');
    if ((statusAfterJson.activeSessions || []).some((session) => session.id === generatedSessionId)) {
      const postStopComplete = runNodeScript(liveCompleteScript, ['--id', generatedSessionId, '--discarded'], { cwd: repoRoot });
      requireCommandOk(postStopComplete, 'Impeccable Live post-stop generate complete');
      proof.commands.postStopGenerateComplete = postStopComplete.command;
      statusAfter = runNodeScript(liveStatusScript, [], { cwd: repoRoot });
      requireCommandOk(statusAfter, 'Impeccable Live status after post-stop complete');
      statusAfterJson = parseJsonCommand(statusAfter, 'Impeccable Live status after post-stop complete');
    }
    proof.cleanup.statusAfterStop = statusAfterJson;
    proof.cleanup.noLiveServerAfterStop = proof.cleanup.statusAfterStop.liveServer === null;
    proof.cleanup.noActiveSessionsAfterComplete = (proof.cleanup.statusAfterStop.activeSessions || []).length === 0;

    proof.artifactSha256 = {
      loadedScreenshot: sha256(loadedBuffer),
      steerScreenshot: sha256(steerBuffer),
      browserPickerScreenshot: pickerProof.screenshotSha256,
      variantOneScreenshot: sha256(variantOneBuffer),
      variantTwoScreenshot: sha256(variantTwoBuffer),
      sourceFixture: fixture.sha256,
      generateSourcePatchDiff: sha256(Buffer.from(generateSourcePatchDiff)),
    };
    proof.evidenceClassification = {
      proven: [
        'Impeccable Live can be injected into the isolated built-renderer Electron Design Lab page.',
        'The injected Live page chat can send a Steer event from the real browser UI and receive a proxy-agent reply.',
        'The injected Live browser picker can click-select a rendered Agent Elements surface and emit a generate event.',
        'The exact no-HMR source fallback diff for the generated built-renderer variants is written as a review artifact.',
        'A generated variant source fixture can be reflected into the already-running built renderer through Live no-HMR fallback.',
        'The Live cycling UI can switch between reflected variants in the built-renderer Design Lab.',
        'The Live helper can be completed and stopped with no remaining active sessions.',
      ],
      notProven: [
        'Full Electron dev-server source HMR for Live edits.',
        'Production source accept rewrite for the built Electron app.',
        'A rebuilt renderer artifact containing the temporary Live variants.',
        'A live Paul design session or Paul taste/workflow acceptance.',
        'Figma canvas roundtrip or Code Connect access.',
      ],
    };
    proof.status = 'passed';
    proof.completedAt = new Date().toISOString();
    await writeProof();
    return { proof, proofPath };
  } catch (error) {
    proof.status = 'failed';
    proof.error = error instanceof Error ? error.message : String(error);
    proof.completedAt = new Date().toISOString();
    await writeProof().catch(() => undefined);
    throw error;
  } finally {
    if (generatedSessionId && !generatedSessionCompleted) {
      runNodeScript(liveCompleteScript, ['--id', generatedSessionId, '--error', 'Design Lab Live rehearsal cleanup.'], { cwd: repoRoot }).exitCode;
    }
    if (liveStarted) {
      runNodeScript(liveServerScript, ['stop', '--keep-inject'], { cwd: repoRoot, timeout: 20_000 });
    }
  }
}

async function main() {
  log('checking built app artifacts');
  await assertBuiltAppExists();

  log('creating isolated preview workspace and profile');
  const workspacePath = await createPreviewWorkspace();
  const userDataPath = await fs.mkdtemp(path.join(os.tmpdir(), 'nimbalyst-agent-elements-preview-user-data-'));
  log('starting static renderer server');
  const rendererServer = await startRendererServer();
  const cdpPort = await getFreePort();

  const env = {
    ...process.env,
    ELECTRON_RENDERER_URL: rendererServer.url,
    ELECTRON_DISABLE_SECURITY_WARNINGS: '1',
    IS_DEV_MODE: 'true',
    PLAYWRIGHT: '1',
    PLAYWRIGHT_TEST: 'true',
    NIMBALYST_NO_FOCUS: '1',
    NIMBALYST_CDP_PORT: String(cdpPort),
    NIMBALYST_PERMISSION_MODE: 'allow-all',
    NIMBALYST_USER_DATA_DIR: userDataPath,
    NIMBALYST_USER_DATA_PATH: userDataPath,
  };

  const launchArgs = [electronMain, '--workspace', workspacePath];
  if (process.platform === 'linux' && process.getuid?.() === 0) {
    launchArgs.push('--no-sandbox');
  }

  log(`launching Electron preview app on CDP port ${cdpPort}`);
  const app = await withTimeout('Electron launch', launchPreviewElectron({ launchArgs, env, cdpPort }), previewElectronLaunchTimeoutMs);

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    await app.close().catch(() => undefined);
    await rendererServer.close().catch(() => undefined);
    if (!keepData) {
      await fs.rm(workspacePath, { recursive: true, force: true }).catch(() => undefined);
      await fs.rm(userDataPath, { recursive: true, force: true }).catch(() => undefined);
    }
  };

  process.once('SIGINT', async () => {
    await close();
    process.exit(0);
  });
  process.once('SIGTERM', async () => {
    await close();
    process.exit(0);
  });

  try {
    log('waiting for first window');
    const page = await withTimeout('first window', app.firstWindow(), previewFirstWindowTimeoutMs);
    log('waiting for app shell');
    await withTimeout('app ready', waitForAppReady(page), previewAppReadyTimeoutMs);
    log('enabling tool rows');
    await withTimeout('tool row settings', enableToolRows(page), previewToolRowsTimeoutMs);
    log('switching to Agent Mode');
    await withTimeout('Agent Mode switch', switchToAgentMode(page), previewAgentModeSwitchTimeoutMs);
    log('seeding preview transcript');
    const sessionId = await withTimeout('preview transcript seed', seedPreviewTranscript(page, workspacePath), 20000);
    log('selecting seeded preview session');
    await withTimeout('preview session selection', selectSeededSession(page, sessionId), 15000);

    if (smokeMode) {
      log('running smoke checks');
      await withTimeout('preview smoke checks', smokeCheck(page), 20000);
      console.log('Agent Elements preview smoke passed.');
      await close();
      return;
    }

    if (captureArtifactsMode) {
      log('running smoke checks before capture');
      await withTimeout('preview smoke checks', smokeCheck(page), 20000);
      log('capturing running-app visual artifacts');
      const result = await withTimeout('preview artifact capture', capturePreviewArtifacts(page, sessionId, workspacePath), 45000);
      console.log(JSON.stringify({
        manifest: result.manifest,
        captures: result.captures.map((capture) => ({
          id: capture.id,
          path: capture.path,
          sha256: capture.sha256,
          viewport: capture.viewport,
          theme: capture.theme,
          motion: capture.motion,
        })),
        motionVideo: result.motionVideo,
      }, null, 2));
      await close();
      return;
    }

    if (proxyRehearsalMode) {
      const result = await withTimeout('Design Lab proxy rehearsal', runDesignLabProxyRehearsal(page, sessionId, workspacePath), 45000);
      console.log(JSON.stringify({
        proof: path.relative(wrapperRoot, result.proofPath),
        measurements: result.proof.measurements,
        artifacts: result.proof.artifacts,
        sourcePatch: result.proof.sourcePatch,
        evidenceClassification: result.proof.evidenceClassification,
      }, null, 2));
      await close();
      return;
    }

    if (impeccableLiveRehearsalMode) {
      const result = await withTimeout('Design Lab Impeccable Live rehearsal', runDesignLabImpeccableLiveRehearsal(page, sessionId, workspacePath), 75000);
      console.log(JSON.stringify({
        proof: path.relative(wrapperRoot, result.proofPath),
        live: result.proof.live,
        steer: result.proof.steer,
        generate: result.proof.generate,
        sourceFallback: {
          path: result.proof.sourceFallback.path,
          elapsedMs: result.proof.sourceFallback.elapsedMs,
          reflectionClass: result.proof.sourceFallback.reflectionClass,
          variantOneTextObserved: result.proof.sourceFallback.variantOneTextObserved,
          variantTwoTextObservedAfterCycle: result.proof.sourceFallback.variantTwoTextObservedAfterCycle,
        },
        cleanup: {
          noLiveServerAfterStop: result.proof.cleanup.noLiveServerAfterStop,
          noActiveSessionsAfterComplete: result.proof.cleanup.noActiveSessionsAfterComplete,
        },
      }, null, 2));
      await close();
      return;
    }

    console.log([
      'Agent Elements preview is running.',
      `Renderer: ${rendererServer.url}`,
      `Workspace: ${workspacePath}`,
      `User data: ${userDataPath}`,
      '',
      'The Electron window was shown inactive to avoid stealing focus.',
      'Close the window or press Ctrl-C here to stop the preview.',
    ].join('\n'));

    await new Promise((resolve) => {
      app.onExit(resolve);
    });
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
