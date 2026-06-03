import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { SmartyServerPanel } from '../components/GlobalSettings/panels/SmartyServerPanel';
import type { ProviderConfig } from '../store/atoms/appSettings';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';

const runtimeHealthSourceFiles = [
  'packages/electron/src/renderer/components/GlobalSettings/panels/SmartyServerPanel.tsx',
  'packages/electron/src/renderer/components/GlobalSettings/panels/providerPanelChrome.ts',
  'packages/electron/src/renderer/components/GlobalSettings/panels/__tests__/SmartyServerPanel.test.tsx',
  'packages/electron/src/renderer/components/Settings/SettingsView.tsx',
  'packages/electron/src/renderer/components/WorkspaceSummaryHeader.tsx',
  'packages/electron/src/renderer/store/atoms/appSettings.ts',
  'packages/runtime/src/ai/server/utils/modelConfigUtils.ts',
  'docs/design-iteration-source-map.json',
];

const readyRuntimeHealth = {
  runtime: 'ready',
  localMode: { localOnly: true },
  modelBackend: {
    backend: 'cliproxyapi',
    selectedModel: 'gpt-5.5',
  },
  cliProxy: { reachable: true },
  langSmithTracing: { enabled: true, project: 'smarty-code-dev' },
  workspace: { path: workspacePath },
  optionalCapabilities: [
    { id: 'browser', label: 'Browser automation', status: 'ready' },
    { id: 'shell', label: 'Shell execution', status: 'ready' },
  ],
};

const degradedRuntimeHealth = {
  runtime: 'ready',
  localMode: { localOnly: true },
  modelBackend: {
    backend: 'cliproxyapi',
    selectedModel: 'gpt-5.5',
  },
  cliProxy: { reachable: false },
  langSmithTracing: { enabled: false },
  workspace: { path: workspacePath },
  optionalCapabilities: [
    { id: 'browser', label: 'Browser automation', status: 'degraded' },
    { id: 'rive-preview', label: 'Rive preview bridge', status: 'missing' },
  ],
  recovery: { cliProxy: 'Restart CLIProxyAPI from Settings, then test Smarty Server again.' },
};

const longWorkspacePath = `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/GlobalSettings/panels/smarty-server-runtime-health/very-long-local-first-workspace-with-nested-agent-proof-artifacts`;
const longServerUrl =
  'http://127.0.0.1:8788/workspaces/smarty-code/design-iteration/runtime-health/probes/compact-overflow-review/very-long-local-loopback-endpoint?surface=runtime-health-smarty-server&mode=delegated-proxy';
const longAssistantId =
  'runtime_health_probe_for_delegated_proxy_acceptance_with_long_assistant_identity_and_compact_wrapping_proof';

const longRuntimeHealth = {
  runtime: 'ready',
  localMode: { localOnly: true },
  modelBackend: {
    backend: 'cliproxyapi',
    selectedModel: 'smarty-server:daily_driver_runtime_health_probe_with_extremely_long_assistant_identifier',
  },
  cliProxy: { reachable: false },
  langSmithTracing: { enabled: true, project: 'smarty-code-design-iteration-runtime-health-stress-review' },
  workspace: { path: longWorkspacePath },
  optionalCapabilities: [
    {
      id: 'browser-automation-replay-channel',
      label: 'Browser automation replay channel with a long capability label',
      status: 'degraded',
    },
    {
      id: 'local-rive-runtime-preview-bridge',
      label: 'Local Rive runtime preview bridge for authored animation review',
      status: 'missing',
    },
  ],
  recovery: {
    cliProxy: 'Restart CLIProxyAPI from Settings, then rerun the runtime-health probe for this long local workspace path.',
  },
};

function makeConfig(overrides: Partial<ProviderConfig>): ProviderConfig {
  return {
    enabled: true,
    baseUrl: 'http://127.0.0.1:8788',
    defaultModel: 'smarty-server:smarty_coding_agent',
    models: [],
    testStatus: 'idle',
    ...overrides,
  };
}

function RuntimeHealthPanel({ config }: { config: ProviderConfig }) {
  return (
    <SmartyServerPanel
      config={config}
      apiKeys={{ 'smarty-server': '' }}
      availableModels={[]}
      loading={false}
      onToggle={() => {}}
      onApiKeyChange={() => {}}
      onModelToggle={() => {}}
      onSelectAllModels={() => {}}
      onTestConnection={async () => {}}
      onConfigChange={() => {}}
    />
  );
}

const meta = {
  title: 'Design Workflow/Runtime Health/Smarty Server',
  parameters: {
    designWorkflow: {
      sourceMapId: 'runtime-health-smarty-server',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: runtimeHealthSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '25:2',
        uploadedAssetNodeId: '24:2',
        sharedPluginDataKey: 'sourceMapManifest',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      selectors: [
        '[data-testid="agent-elements-smarty-server-panel"]',
        '[data-testid="smarty-server-runtime-health"]',
        '[data-testid="smarty-server-health-runtime"]',
        '[data-testid="smarty-server-health-local-mode"]',
        '[data-testid="smarty-server-health-cliproxy"]',
        '[data-testid="smarty-server-degraded-capabilities"]',
        '[data-testid="smarty-server-health-recovery"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-runtime-health-lab/runtime-health-state-matrix.png',
        'output/playwright/design-iteration-runtime-health-lab/runtime-health-reduced-motion.png',
        'output/playwright/design-iteration-runtime-health-lab/runtime-health-compact-loading-empty.png',
        'output/playwright/design-iteration-runtime-health-lab/runtime-health-motion.webm',
      ],
      proofTargets: [
        'ready local-only runtime',
        'degraded CLIProxy',
        'last successful health snapshot',
        'failed health check recovery',
        'compact responsive panel width',
        'empty disabled runtime state',
        'testing in-progress loading state',
        'long workspace path and model overflow',
        'motion video',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function RuntimeHealthShell({
  children,
  label,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  scopeMotion?: 'reduced';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-runtime-health-lab-surface smarty-motion-scope"
        data-component="RuntimeHealthDesignWorkflow"
        data-motion={scopeMotion}
        data-testid="runtime-health-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Runtime Health / Smarty Server</h1>
            <p>
              Production Smarty Server settings health surface mapped to
              runtime config persistence, workspace summary status, and local
              recovery states.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function RuntimeHealthFrame({
  children,
  label,
  tone = 'neutral',
}: {
  children: ReactNode;
  label: string;
  tone?: 'neutral' | 'loading' | 'empty' | 'warning';
}) {
  return (
    <article
      className="smarty-runtime-health-review-frame"
      data-component="RuntimeHealthReviewFrame"
      data-status-tone={tone}
    >
      <div className="smarty-runtime-health-review-label">{label}</div>
      <div className="smarty-runtime-health-review-surface">{children}</div>
    </article>
  );
}

function RuntimeHealthStatusBridge({
  children,
  label,
  message,
  status,
}: {
  children: ReactNode;
  label: string;
  message: string;
  status: 'loading' | 'empty' | 'warning';
}) {
  return (
    <div
      className="smarty-runtime-health-status-bridge"
      data-component="RuntimeHealthStatusBridge"
      data-status={status}
    >
      <div className="smarty-runtime-health-status-row">
        <span>{label}</span>
        <strong>{message}</strong>
      </div>
      {children}
    </div>
  );
}

function RuntimeHealthInputProofReadout({
  assistantId,
  serverUrl,
}: {
  assistantId: string;
  serverUrl: string;
}) {
  return (
    <div
      className="smarty-runtime-health-input-proof"
      data-testid="runtime-health-input-proof-readout"
    >
      <div>
        <span>Server URL</span>
        <code data-testid="runtime-health-long-server-url-proof">{serverUrl}</code>
      </div>
      <div>
        <span>Assistant ID</span>
        <code data-testid="runtime-health-long-assistant-id-proof">{assistantId}</code>
      </div>
    </div>
  );
}

function RuntimeHealthMatrix() {
  return (
    <div className="smarty-runtime-health-grid">
      <RuntimeHealthFrame label="Ready local-only">
        <RuntimeHealthPanel
          config={makeConfig({
            testStatus: 'success',
            runtimeHealth: readyRuntimeHealth,
            runtimeHealthCheckedAt: '2026-05-27T08:15:00.000Z',
          })}
        />
      </RuntimeHealthFrame>

      <RuntimeHealthFrame label="Degraded CLIProxy">
        <RuntimeHealthPanel
          config={makeConfig({
            testStatus: 'success',
            runtimeHealth: degradedRuntimeHealth,
            runtimeHealthRecovery: 'Restart CLIProxyAPI from Settings, then test Smarty Server again.',
            runtimeHealthCheckedAt: '2026-05-27T08:16:00.000Z',
          })}
        />
      </RuntimeHealthFrame>

      <RuntimeHealthFrame label="Last successful snapshot">
        <RuntimeHealthPanel
          config={makeConfig({
            testStatus: 'idle',
            runtimeHealth: undefined,
            lastSuccessfulRuntimeHealth: readyRuntimeHealth,
            lastSuccessfulRuntimeHealthCheckedAt: '2026-05-27T08:12:00.000Z',
          })}
        />
      </RuntimeHealthFrame>

      <RuntimeHealthFrame label="Failed health check">
        <RuntimeHealthPanel
          config={makeConfig({
            testStatus: 'error',
            testMessage: 'Smarty Server did not answer /health on 127.0.0.1:8788.',
            runtimeHealth: undefined,
            runtimeHealthRecovery: 'Start smarty-server locally, then use Test to refresh runtime health.',
            runtimeHealthWarnings: ['CLIProxyAPI unavailable'],
            lastSuccessfulRuntimeHealth: readyRuntimeHealth,
            lastSuccessfulRuntimeHealthCheckedAt: '2026-05-27T08:12:00.000Z',
          })}
        />
      </RuntimeHealthFrame>
    </div>
  );
}

function RuntimeHealthStressMatrix() {
  return (
    <div className="smarty-runtime-health-stress-grid">
      <RuntimeHealthFrame label="Compact loading" tone="loading">
        <div className="smarty-runtime-health-compact-frame">
          <RuntimeHealthStatusBridge
            label="Runtime probe"
            message="Testing connection while preserving configured endpoint and assistant identity."
            status="loading"
          >
            <RuntimeHealthPanel
              config={makeConfig({
                baseUrl: 'http://127.0.0.1:8788',
                defaultModel: 'smarty-server:runtime_health_probe',
                testStatus: 'testing',
              })}
            />
          </RuntimeHealthStatusBridge>
        </div>
      </RuntimeHealthFrame>

      <RuntimeHealthFrame label="Empty disabled runtime" tone="empty">
        <RuntimeHealthStatusBridge
          label="No active health"
          message="Disabled provider state intentionally has no runtime health snapshot."
          status="empty"
        >
          <RuntimeHealthPanel
            config={makeConfig({
              enabled: false,
              baseUrl: '',
              defaultModel: '',
              testStatus: 'idle',
              runtimeHealth: undefined,
              lastSuccessfulRuntimeHealth: undefined,
            })}
          />
        </RuntimeHealthStatusBridge>
      </RuntimeHealthFrame>

      <RuntimeHealthFrame label="Long degraded snapshot" tone="warning">
        <RuntimeHealthStatusBridge
          label="Overflow probe"
          message="Long workspace, model, tracing project, and capability labels wrap inside the review surface."
          status="warning"
          >
            <RuntimeHealthPanel
              config={makeConfig({
                baseUrl: longServerUrl,
                defaultModel: `smarty-server:${longAssistantId}`,
                testStatus: 'success',
                runtimeHealth: longRuntimeHealth,
                runtimeHealthRecovery: longRuntimeHealth.recovery.cliProxy,
                runtimeHealthCheckedAt: '2026-05-28T21:05:00.000Z',
              })}
            />
            <RuntimeHealthInputProofReadout
              assistantId={longAssistantId}
              serverUrl={longServerUrl}
            />
          </RuntimeHealthStatusBridge>
        </RuntimeHealthFrame>
    </div>
  );
}

export const RuntimeHealthStateMatrix: Story = {
  render: () => (
    <RuntimeHealthShell label="state matrix">
      <RuntimeHealthMatrix />
    </RuntimeHealthShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <RuntimeHealthShell label="reduced" scopeMotion="reduced">
      <RuntimeHealthMatrix />
    </RuntimeHealthShell>
  ),
};

export const CompactLoadingEmptyState: Story = {
  render: () => (
    <RuntimeHealthShell label="compact + loading">
      <RuntimeHealthStressMatrix />
    </RuntimeHealthShell>
  ),
};
