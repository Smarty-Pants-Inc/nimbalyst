import { useEffect, useRef, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { ClaudeCodePanel } from '../components/GlobalSettings/panels/ClaudeCodePanel';
import { CopilotCLIPanel } from '../components/GlobalSettings/panels/CopilotCLIPanel';
import { OpenAICodexPanel } from '../components/GlobalSettings/panels/OpenAICodexPanel';
import { OpenCodePanel } from '../components/GlobalSettings/panels/OpenCodePanel';
import { ProjectAIProvidersPanel } from '../components/Settings/panels/ProjectAIProvidersPanel';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';
const providerSetupRelativeSourcePath =
  'packages/electron/src/renderer/components/Settings/panels/ProjectAIProvidersPanel.tsx';

const providerSetupSourceFiles = [
  'packages/electron/src/renderer/components/GlobalSettings/panels/OpenAICodexPanel.tsx',
  'packages/electron/src/renderer/components/GlobalSettings/panels/ClaudeCodePanel.tsx',
  'packages/electron/src/renderer/components/GlobalSettings/panels/OpenCodePanel.tsx',
  'packages/electron/src/renderer/components/GlobalSettings/panels/CopilotCLIPanel.tsx',
  'packages/electron/src/renderer/components/Settings/panels/ProjectAIProvidersPanel.tsx',
  'packages/electron/src/renderer/components/GlobalSettings/panels/providerPanelChrome.ts',
  'packages/electron/src/renderer/components/GlobalSettings/SettingsToggle.tsx',
  'packages/electron/src/renderer/store/atoms/appSettings.ts',
  'docs/AI_PROVIDER_TYPES.md',
  'docs/design-iteration-source-map.json',
];

type ProviderConfigFixture = {
  enabled: boolean;
  models: string[];
  defaultModel?: string;
  authMethod?: string;
  testStatus?: 'idle' | 'testing' | 'success' | 'error';
  testMessage?: string;
};

type OpenCodeConfigFixture = {
  model?: string | null;
  autoupdate?: boolean;
  provider?: Record<
    string,
    {
      name?: string;
      options?: Record<string, string>;
      models?: Record<string, { name?: string }>;
    }
  >;
};

type ProviderSetupMockOptions = {
  codexLoggedIn?: boolean;
  delayMs?: number;
  emptyProjectSettings?: boolean;
  emptyModels?: boolean;
  longLabels?: boolean;
};

const noop = () => {};
const noopAsync = async () => {};

const openCodeConfig: OpenCodeConfigFixture = {
  model: 'lmstudio/qwen3-coder-local',
  autoupdate: false,
  provider: {
    lmstudio: {
      name: 'LM Studio (local)',
      options: { baseURL: 'http://127.0.0.1:1234/v1' },
      models: {
        'qwen3-coder-local': { name: 'Qwen3 Coder Local' },
        'gpt-oss-20b': { name: 'GPT OSS 20B' },
      },
    },
  },
};

const defaultProviderSettings = {
  'claude-code': {
    enabled: true,
    models: ['claude-sonnet-4.5'],
    defaultModel: 'claude-sonnet-4.5',
  },
  claude: {
    enabled: true,
    models: ['claude-sonnet-4.5'],
    defaultModel: 'claude-sonnet-4.5',
  },
  openai: {
    enabled: true,
    models: ['gpt-5.5', 'gpt-5.5-codex'],
    defaultModel: 'gpt-5.5-codex',
  },
  lmstudio: {
    enabled: false,
    models: [],
  },
};

const emptyProviderSettings = {
  'claude-code': { enabled: false, models: [] },
  claude: { enabled: false, models: [] },
  openai: { enabled: false, models: [] },
  lmstudio: { enabled: false, models: [] },
};

const defaultGroupedModels = {
  'claude-code': [
    { id: 'claude-sonnet-4.5', name: 'Claude Sonnet 4.5', provider: 'claude-code' },
  ],
  claude: [
    { id: 'claude-sonnet-4.5', name: 'Claude Sonnet 4.5', provider: 'claude' },
    { id: 'claude-haiku-4.5', name: 'Claude Haiku 4.5', provider: 'claude' },
  ],
  openai: [
    { id: 'gpt-5.5', name: 'GPT-5.5', provider: 'openai' },
    { id: 'gpt-5.5-codex', name: 'GPT-5.5 Codex', provider: 'openai' },
  ],
};

const longGroupedModels = {
  ...defaultGroupedModels,
  openai: [
    {
      id: 'gpt-5.5-codex-design-iteration-long-context-proof',
      name: 'GPT-5.5 Codex design iteration provider settings overflow proof with long account and workspace label',
      provider: 'openai',
    },
  ],
};

function delayed<T>(value: T, delayMs = 0): Promise<T> {
  if (delayMs <= 0) {
    return Promise.resolve(value);
  }
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), delayMs);
  });
}

function installProviderSetupElectronApiMock(options: ProviderSetupMockOptions = {}) {
  const browserGlobal = window as typeof window & {
    electronAPI?: Record<string, any>;
  };
  const {
    codexLoggedIn = true,
    delayMs = 0,
    emptyProjectSettings = false,
    emptyModels = false,
    longLabels = false,
  } = options;

  const groupedModels = emptyModels ? {} : longLabels ? longGroupedModels : defaultGroupedModels;
  const providerSettings = emptyProjectSettings ? emptyProviderSettings : defaultProviderSettings;
  const apiKeys = emptyProjectSettings ? {} : { anthropic: 'configured', openai: 'configured' };

  browserGlobal.electronAPI = {
    ...browserGlobal.electronAPI,
    on: () => () => {},
    off: () => {},
    send: () => {},
    invoke: async (channel: string, ...args: any[]) => {
      switch (channel) {
        case 'openai-codex:check-login':
          return delayed({
            installed: true,
            isLoggedIn: codexLoggedIn,
            authMode: codexLoggedIn ? 'chatgpt' : null,
            email: codexLoggedIn ? 'designer@smarty.local' : null,
            planType: codexLoggedIn ? 'Team' : null,
            message: codexLoggedIn ? 'Signed in with ChatGPT Team' : 'Sign in required',
          }, delayMs);
        case 'openai-codex:login-chatgpt':
        case 'openai-codex:login-apikey':
        case 'openai-codex:logout':
        case 'claude-code:login':
        case 'claude-code:logout':
        case 'cli:install':
        case 'ai:saveProjectSettings':
        case 'ai:saveProjectTrackerAutomation':
          return delayed({ success: true }, delayMs);
        case 'claude-code:check-login':
          return delayed({
            isLoggedIn: true,
            hasOAuthToken: true,
            isExpired: false,
            email: longLabels ? 'designer+provider-settings-overflow-proof@smarty.local' : 'designer@smarty.local',
            organization: longLabels ? 'Smarty Pants Design Iteration Organization With Long Name' : 'Smarty Pants',
            subscriptionType: 'Team',
            tokenSource: 'oauth',
          }, delayMs);
        case 'cli:checkInstallation':
          return delayed(args[0] === 'opencode'
            ? { installed: true, version: '0.7.0' }
            : { installed: false }, delayMs);
        case 'opencode-config:read':
          return delayed({
            success: true,
            config: openCodeConfig,
            configPath: '~/.config/opencode/opencode.json',
          }, delayMs);
        case 'opencode-config:merge':
        case 'opencode-config:remove-lmstudio':
          return delayed({ success: true, config: openCodeConfig }, delayMs);
        case 'opencode-config:upsert-lmstudio':
          return delayed({
            success: true,
            config: openCodeConfig,
            modelIds: Object.keys(openCodeConfig.provider?.lmstudio?.models ?? {}),
          }, delayMs);
        case 'ai:getProjectSettings':
          return delayed({
            success: true,
            overrides: emptyProjectSettings ? {} : {
              defaultProvider: 'openai-codex',
              providers: {
                'claude-code': {
                  enabled: true,
                  models: ['claude-sonnet-4.5'],
                  apiKey: '',
                },
                openai: {
                  enabled: false,
                  models: ['gpt-5.5'],
                  apiKey: '',
                },
              },
            },
          }, delayMs);
        case 'ai:getProjectTrackerAutomation':
          return delayed({
            success: true,
            override: emptyProjectSettings ? null : { enabled: true, autoCloseOnCommit: true },
          }, delayMs);
        default:
          return delayed({ success: true }, delayMs);
      }
    },
    claudeCode: {
      ...browserGlobal.electronAPI?.claudeCode,
      getSettings: async () => delayed({
        projectCommandsEnabled: true,
        userCommandsEnabled: true,
      }, delayMs),
      setProjectCommandsEnabled: async () => {},
      setUserCommandsEnabled: async () => {},
      getEnv: async () => delayed({
        CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS: '1',
        SMARTY_DESIGN_LAB_PROFILE: 'provider-setup',
      }, delayMs),
      setEnv: async () => {},
    },
    aiGetSettings: async () => delayed({
      customClaudeCodePath: '/opt/smarty/bin/claude-wrapper',
      planTrackingEnabled: true,
      providerSettings,
      apiKeys,
    }, delayMs),
    aiSaveSettings: async () => {},
    aiGetAllModels: async () => delayed({
      success: true,
      grouped: groupedModels,
    }, delayMs),
    openFileDialog: async () => ({ canceled: true, filePaths: [] }),
    cliCheckClaudeCodeWindowsInstallation: async () => delayed({
      isPlatformWindows: false,
      claudeCodeVersion: undefined,
    }, delayMs),
  };

  if (typeof browserGlobal.alert !== 'function') {
    browserGlobal.alert = noop as typeof window.alert;
  }
}

function makeConfig(overrides: Partial<ProviderConfigFixture> = {}): ProviderConfigFixture {
  return {
    enabled: true,
    models: [],
    testStatus: 'idle',
    ...overrides,
  };
}

function ProviderSetupShell({
  children,
  label,
  layout,
  scopeMotion,
  storyApi,
}: {
  children: ReactNode;
  label: string;
  layout?: 'compact';
  scopeMotion?: 'reduced' | 'slow';
  storyApi?: ProviderSetupMockOptions;
}) {
  installProviderSetupElectronApiMock(storyApi);

  return (
    <JotaiProvider store={createStore()}>
      <main className="smarty-storybook-canvas">
        <section
          className="smarty-storybook-surface smarty-provider-setup-lab-surface smarty-motion-scope"
          data-component="ProviderSetupDesignWorkflow"
          data-layout={layout}
          data-motion={scopeMotion}
          data-testid="provider-setup-design-workflow"
        >
          <header className="smarty-storybook-meta">
            <div>
              <h1>Provider Setup / Settings</h1>
              <p>
                Production provider-auth and project-override panels mapped to
                explicit auth boundaries, local CLI states, and safe credential handling.
              </p>
            </div>
            <span className="smarty-storybook-state-label">{label}</span>
          </header>
          {children}
        </section>
      </main>
    </JotaiProvider>
  );
}

function AutoExpandedProjectProvidersPanel({
  expandProviderId,
  workspaceName,
}: {
  expandProviderId?: string;
  workspaceName: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expandProviderId) {
      return undefined;
    }
    let attempts = 0;
    const intervalId = window.setInterval(() => {
      attempts += 1;
      const button = rootRef.current?.querySelector<HTMLElement>(
        `[data-testid="agent-elements-project-ai-provider-header-${expandProviderId}"]`,
      );
      if (button) {
        button.click();
        window.clearInterval(intervalId);
      }
      if (attempts > 30) {
        window.clearInterval(intervalId);
      }
    }, 80);
    return () => window.clearInterval(intervalId);
  }, [expandProviderId]);

  return (
    <div ref={rootRef}>
      <ProjectAIProvidersPanel
        workspaceName={workspaceName}
        workspacePath={workspacePath}
      />
    </div>
  );
}

function ProviderSetupEmptyFallback() {
  return (
    <div
      className="smarty-provider-setup-empty-fallback"
      data-component="ProviderSetupEmptyFallback"
      data-testid="provider-setup-empty-state"
    >
      <strong>No project overrides or model catalog</strong>
      <span>
        Empty credential state stays explicit: no real secrets, no environment
        fallback, and no hidden provider defaults.
      </span>
      <code>{providerSetupRelativeSourcePath}</code>
    </div>
  );
}

function ProviderSetupProgressBridge() {
  return (
    <div
      className="smarty-provider-setup-progress-bridge"
      data-component="ProviderSetupProgressBridge"
      data-testid="provider-setup-loading-progress"
    >
      <span className="smarty-provider-setup-progress-dot" />
      <div>
        <strong>Loading provider auth and project overrides</strong>
        <span>
          Slow-motion trace path keeps spinner, disabled controls, and final
          settings load visible for review.
        </span>
      </div>
    </div>
  );
}

function ProviderSetupFrame({
  children,
  label,
  span = 'single',
}: {
  children: ReactNode;
  label: string;
  span?: 'single' | 'wide';
}) {
  return (
    <article
      className="smarty-provider-setup-review-frame"
      data-component="ProviderSetupReviewFrame"
      data-span={span}
    >
      <div className="smarty-provider-setup-review-label">{label}</div>
      <div className="smarty-provider-setup-review-surface">{children}</div>
    </article>
  );
}

function ProviderSetupMatrix() {
  return (
    <div className="smarty-provider-setup-grid">
      <ProviderSetupFrame label="Codex account auth">
        <OpenAICodexPanel
          config={makeConfig({ defaultModel: 'gpt-5.5-codex' }) as any}
          apiKeys={{}}
          availableModels={[]}
          loading={false}
          onToggle={noop}
          onApiKeyChange={noop}
          onModelToggle={noop}
          onSelectAllModels={noop}
          onTestConnection={noopAsync}
          onConfigChange={noop}
        />
      </ProviderSetupFrame>

      <ProviderSetupFrame label="Claude Agent controls">
        <ClaudeCodePanel
          config={makeConfig({ authMethod: 'login', defaultModel: 'claude-sonnet-4.5' }) as any}
          apiKeys={{}}
          availableModels={[]}
          loading={false}
          onToggle={noop}
          onApiKeyChange={noop}
          onModelToggle={noop}
          onSelectAllModels={noop}
          onTestConnection={noopAsync}
          onConfigChange={noop}
        />
      </ProviderSetupFrame>

      <ProviderSetupFrame label="OpenCode local model path">
        <OpenCodePanel
          config={makeConfig({ defaultModel: 'lmstudio/qwen3-coder-local', testStatus: 'success' }) as any}
          apiKeys={{}}
          availableModels={[]}
          loading={false}
          onToggle={noop}
          onApiKeyChange={noop}
          onModelToggle={noop}
          onSelectAllModels={noop}
          onTestConnection={noopAsync}
          onConfigChange={noop}
        />
      </ProviderSetupFrame>

      <ProviderSetupFrame label="Copilot CLI missing">
        <CopilotCLIPanel
          config={makeConfig({ defaultModel: 'copilot-cli:default' }) as any}
          apiKeys={{}}
          availableModels={[]}
          loading={false}
          onToggle={noop}
          onApiKeyChange={noop}
          onModelToggle={noop}
          onSelectAllModels={noop}
          onTestConnection={noopAsync}
          onConfigChange={noop}
        />
      </ProviderSetupFrame>

      <ProviderSetupFrame label="Project overrides" span="wide">
        <ProjectAIProvidersPanel
          workspaceName="Smarty Code Design Iteration"
          workspacePath={workspacePath}
        />
      </ProviderSetupFrame>
    </div>
  );
}

const meta = {
  title: 'Design Workflow/Provider Setup/Settings',
  parameters: {
    designWorkflow: {
      sourceMapId: 'provider-setup-settings',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: providerSetupSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '52:2',
        uploadedAssetNodeId: '52:18',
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
        '[data-testid="provider-setup-design-workflow"]',
        '[data-testid="agent-elements-openai-codex-panel"]',
        '[data-testid="agent-elements-claude-code-panel"]',
        '[data-testid="agent-elements-opencode-panel"]',
        '[data-testid="agent-elements-copilot-cli-panel"]',
        '[data-testid="agent-elements-project-ai-providers-panel"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-ease-out',
      ],
      credentialBoundary: {
        realSecretsInStory: false,
        sourceOfTruth: 'Explicitly configured app/project settings and provider CLI auth only',
        envApiKeyFallbackAllowed: false,
      },
      proofArtifacts: [
        'output/playwright/design-iteration-provider-setup-lab/provider-setup-state-matrix.png',
        'output/playwright/design-iteration-provider-setup-lab/provider-setup-reduced-motion.png',
        'output/playwright/design-iteration-provider-setup-lab/provider-setup-compact-empty-overflow.png',
        'output/playwright/design-iteration-provider-setup-lab/provider-setup-loading-progress.png',
        'output/playwright/design-iteration-provider-setup-lab/provider-setup-motion.webm',
      ],
      proofTargets: [
        'Codex ChatGPT sign-in state',
        'Claude Agent account and project-safe controls',
        'OpenCode local LM Studio bridge',
        'Copilot CLI missing/install state',
        'project-level provider overrides',
        'compact narrow viewport provider settings stress',
        'empty no-results project override state',
        'long overflow wrap path and account label stress',
        'loading progress state',
        'motion video trace',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ProviderSetupStateMatrix: Story = {
  render: () => (
    <ProviderSetupShell label="state matrix">
      <ProviderSetupMatrix />
    </ProviderSetupShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <ProviderSetupShell label="reduced" scopeMotion="reduced">
      <ProviderSetupMatrix />
    </ProviderSetupShell>
  ),
};

export const CompactEmptyOverflowRecovery: Story = {
  render: () => (
    <ProviderSetupShell
      label="compact empty recovery overflow"
      layout="compact"
      scopeMotion="reduced"
      storyApi={{
        codexLoggedIn: false,
        emptyProjectSettings: true,
        emptyModels: true,
        longLabels: true,
      }}
    >
      <div className="smarty-provider-setup-compact-stack">
        <ProviderSetupFrame label="Compact Codex signed out recovery">
          <OpenAICodexPanel
            config={makeConfig({
              defaultModel: 'gpt-5.5-codex-design-iteration-provider-settings-overflow-proof',
            }) as any}
            apiKeys={{}}
            availableModels={[]}
            loading={false}
            onToggle={noop}
            onApiKeyChange={noop}
            onModelToggle={noop}
            onSelectAllModels={noop}
            onTestConnection={noopAsync}
            onConfigChange={noop}
          />
        </ProviderSetupFrame>
        <ProviderSetupFrame label="Empty project overrides / no model catalog" span="wide">
          <AutoExpandedProjectProvidersPanel
            expandProviderId="openai"
            workspaceName="Smarty Code Design Iteration With A Long Workspace Name For Provider Settings Overflow Review"
          />
        </ProviderSetupFrame>
        <ProviderSetupFrame label="Long credential boundary note" span="wide">
          <ProviderSetupEmptyFallback />
        </ProviderSetupFrame>
      </div>
    </ProviderSetupShell>
  ),
};

export const LoadingProgressMotionTrace: Story = {
  render: () => (
    <ProviderSetupShell
      label="loading progress motion trace"
      scopeMotion="slow"
      storyApi={{ delayMs: 2600 }}
    >
      <div className="smarty-provider-setup-loading-grid">
        <ProviderSetupFrame label="Codex auth check loading">
          <OpenAICodexPanel
            config={makeConfig({ defaultModel: 'gpt-5.5-codex' }) as any}
            apiKeys={{}}
            availableModels={[]}
            loading
            onToggle={noop}
            onApiKeyChange={noop}
            onModelToggle={noop}
            onSelectAllModels={noop}
            onTestConnection={noopAsync}
            onConfigChange={noop}
          />
        </ProviderSetupFrame>
        <ProviderSetupFrame label="Project overrides loading progress" span="wide">
          <ProjectAIProvidersPanel
            workspaceName="Smarty Code Design Iteration"
            workspacePath={workspacePath}
          />
        </ProviderSetupFrame>
        <ProviderSetupFrame label="Motion trace checkpoint" span="wide">
          <ProviderSetupProgressBridge />
        </ProviderSetupFrame>
      </div>
    </ProviderSetupShell>
  ),
};
