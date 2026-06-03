import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { QuickOpen } from '../components/QuickOpen';
import { ProjectQuickOpen } from '../components/ProjectQuickOpen';
import { SessionQuickOpen } from '../components/SessionQuickOpen';
import { PromptQuickOpen } from '../components/PromptQuickOpen';
import {
  fileMentionOptionsAtom,
  sessionPendingPromptAtom,
  sessionProcessingAtom,
  sessionUnreadAtom,
} from '../store';
import type { TypeaheadOption } from '../components/Typeahead/GenericTypeahead';

const workspacePath = '/workspace/smarty-code/design-iteration';
const docsPath = `${workspacePath}/docs`;
const electronPath = `${workspacePath}/forks/nimbalyst/packages/electron`;
const runtimePath = `${workspacePath}/forks/nimbalyst/packages/runtime`;

const quickOpenSourceFiles = [
  'packages/electron/src/renderer/stories/QuickOpenDesignWorkflow.stories.tsx',
  'packages/electron/src/renderer/components/QuickOpen.tsx',
  'packages/electron/src/renderer/components/ProjectQuickOpen.tsx',
  'packages/electron/src/renderer/components/SessionQuickOpen.tsx',
  'packages/electron/src/renderer/components/PromptQuickOpen.tsx',
  'packages/electron/src/renderer/components/__tests__/QuickOpen.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/__tests__/ProjectQuickOpen.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/__tests__/SessionQuickOpen.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/__tests__/PromptQuickOpen.agent-elements.test.tsx',
  'packages/electron/src/shared/KeyboardShortcuts.ts',
  'packages/electron/.storybook/preview.css',
  'forks/nimbalyst/docs/UI_PATTERNS.md',
  'forks/nimbalyst/docs/REACT_DOM_MARKERS.md',
  'docs/design-iteration-source-map.json',
];

type SearchDriver = {
  testId: string;
  value: string;
  delay?: number;
};

type QuickOpenStoryApiScenario = {
  contentResults?: typeof contentResults;
  fileMentionOptions?: TypeaheadOption[];
  fileNameResults?: typeof fileNameResults;
  openWorkspaces?: string[];
  promptLoading?: boolean;
  prompts?: typeof prompts;
  promptsSuccess?: boolean;
  recentFiles?: string[];
  recentWorkspaces?: Array<{ path: string; name: string; lastOpened: number }>;
  sessionFileIds?: string[];
  sessions?: typeof sessions;
  sessionsSuccess?: boolean;
};

const recentFiles = [
  `${docsPath}/design-iteration-source-map.json`,
  `${electronPath}/src/renderer/components/QuickOpen.tsx`,
  `${electronPath}/src/renderer/components/SessionQuickOpen.tsx`,
  `${runtimePath}/src/ui/AgentElements/AgentElementsPrimitives.css`,
];

const fileNameResults = [
  {
    path: `${docsPath}`,
    type: 'directory',
    isFileNameMatch: true,
    matches: [],
  },
  {
    path: `${docsPath}/design-iteration-workflow-ledger.md`,
    type: 'file',
    isFileNameMatch: true,
    matches: [],
  },
  {
    path: `${electronPath}/src/renderer/stories/DesignWorkflowReviewHub.stories.tsx`,
    type: 'file',
    isFileNameMatch: true,
    matches: [],
  },
];

const contentResults = [
  {
    path: `${docsPath}/design-iteration-workflow-ledger.md`,
    type: 'file',
    matches: [
      {
        line: 18,
        text: 'Design Review Session dashboard connects Paul decisions, source maps, and proof artifacts.',
        start: 0,
        end: 6,
      },
      {
        line: 1607,
        text: 'Extend Storybook to the next priority settings/runtime surfaces.',
        start: 7,
        end: 16,
      },
    ],
  },
  {
    path: `${electronPath}/src/renderer/stories/DesignWorkflowReviewHub.stories.tsx`,
    type: 'file',
    matches: [
      {
        line: 112,
        text: 'primaryProof: output/playwright/design-iteration-review-hub/review-hub-surface-index.png',
        start: 14,
        end: 22,
      },
    ],
  },
];

const sessions = [
  {
    id: 'session-design-map',
    title: 'Map Quick Open review surface',
    provider: 'openai-codex',
    parentSessionId: 'workstream-design-system',
    worktreeId: 'worktree-design-iteration',
    messageCount: 14,
    updatedAt: Date.now() - 18 * 60 * 1000,
    uncommittedCount: 3,
  },
  {
    id: 'session-rive-intake',
    title: 'Rive authored asset intake checklist',
    provider: 'claude',
    parentSessionId: null,
    worktreeId: null,
    messageCount: 7,
    updatedAt: Date.now() - 74 * 60 * 1000,
    uncommittedCount: 0,
  },
  {
    id: 'session-runtime-health',
    title: 'Smarty server runtime health states',
    provider: 'openai',
    parentSessionId: null,
    worktreeId: 'worktree-runtime-health',
    messageCount: 22,
    updatedAt: Date.now() - 5 * 60 * 60 * 1000,
    uncommittedCount: 1,
  },
];

const prompts = [
  {
    id: 'prompt-design-map',
    sessionId: 'session-design-map',
    content: JSON.stringify({
      prompt: 'Create a source-backed Quick Open design review packet with file, project, session, and prompt palette states.',
    }),
    createdAt: Date.now() - 22 * 60 * 1000,
    sessionTitle: 'Map Quick Open review surface',
    provider: 'openai-codex',
    parentSessionId: 'workstream-design-system',
  },
  {
    id: 'prompt-motion-proof',
    sessionId: 'session-rive-intake',
    content: 'Review reduced-motion behavior for palette entry and selected-row emphasis.',
    createdAt: Date.now() - 96 * 60 * 1000,
    sessionTitle: 'Rive authored asset intake checklist',
    provider: 'claude',
    parentSessionId: null,
  },
  {
    id: 'prompt-runtime-health',
    sessionId: 'session-runtime-health',
    content: 'Surface runtime health and local-first constraints without using a generic settings dashboard.',
    createdAt: Date.now() - 6 * 60 * 60 * 1000,
    sessionTitle: 'Smarty server runtime health states',
    provider: 'openai',
    parentSessionId: null,
  },
];

const fileMentionOptions: TypeaheadOption[] = [
  {
    id: 'docs/design-iteration-source-map.json',
    label: 'design-iteration-source-map.json',
    description: 'docs',
    icon: 'description',
    data: {
      path: 'docs/design-iteration-source-map.json',
    },
  },
  {
    id: 'packages/electron/src/renderer/components/QuickOpen.tsx',
    label: 'QuickOpen.tsx',
    description: 'packages/electron/src/renderer/components',
    icon: 'description',
    data: {
      path: 'packages/electron/src/renderer/components/QuickOpen.tsx',
    },
  },
];

const recentWorkspaces = [
  { path: workspacePath, name: 'Smarty Code', lastOpened: Date.now() - 2 * 60 * 1000 },
  {
    path: '/workspace/smarty-sync',
    name: 'Smarty Sync',
    lastOpened: Date.now() - 18 * 60 * 1000,
  },
  {
    path: '/templates/agent-elements-lab',
    name: 'Agent Elements Lab',
    lastOpened: Date.now() - 58 * 60 * 1000,
  },
];

function installQuickOpenStoryApi(apiScenario: QuickOpenStoryApiScenario = {}) {
  if (typeof window === 'undefined') return;

  const storyWindow = window as typeof window & {
    electronAPI?: any;
  };

  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (!navigator.clipboard) {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => undefined,
      },
    });
  }

  const scenarioRecentFiles = apiScenario.recentFiles ?? recentFiles;
  const scenarioFileNameResults = apiScenario.fileNameResults ?? fileNameResults;
  const scenarioContentResults = apiScenario.contentResults ?? contentResults;
  const scenarioSessions = apiScenario.sessions ?? sessions;
  const scenarioPrompts = apiScenario.prompts ?? prompts;
  const scenarioRecentWorkspaces = apiScenario.recentWorkspaces ?? recentWorkspaces;
  const scenarioOpenWorkspaces = apiScenario.openWorkspaces ?? [
    workspacePath,
    '/workspace/smarty-sync',
  ];
  const scenarioSessionFileIds = apiScenario.sessionFileIds ?? [
    'session-design-map',
    'session-runtime-health',
  ];

  storyWindow.electronAPI = {
    ...storyWindow.electronAPI,
    buildQuickOpenCache: async () => ({ success: true, fileCount: scenarioRecentFiles.length }),
    getRecentWorkspaceFiles: async () => scenarioRecentFiles,
    searchWorkspaceFileNames: async () => scenarioFileNameResults,
    searchWorkspaceFileContent: async () => scenarioContentResults,
    invoke: async (channel: string) => {
      if (channel === 'sessions:list') {
        return {
          success: apiScenario.sessionsSuccess ?? true,
          sessions: apiScenario.sessionsSuccess === false ? [] : scenarioSessions,
        };
      }
      if (channel === 'session-files:get-sessions-by-file') {
        return { success: true, sessionIds: scenarioSessionFileIds };
      }
      return { success: true };
    },
    ai: {
      ...storyWindow.electronAPI?.ai,
      listUserPrompts: async () => {
        if (apiScenario.promptLoading) {
          return new Promise(() => undefined);
        }
        return {
          success: apiScenario.promptsSuccess ?? true,
          prompts: apiScenario.promptsSuccess === false ? [] : scenarioPrompts,
        };
      },
    },
    workspaceManager: {
      getRecentWorkspaces: async () => scenarioRecentWorkspaces,
      getOpenWorkspaces: async () => scenarioOpenWorkspaces,
      openWorkspace: async () => ({ success: true }),
    },
  } as any;
}

function createQuickOpenStoryStore(apiScenario: QuickOpenStoryApiScenario = {}) {
  const jotaiStore = createStore();

  jotaiStore.set(
    fileMentionOptionsAtom(workspacePath),
    apiScenario.fileMentionOptions ?? fileMentionOptions
  );
  jotaiStore.set(sessionProcessingAtom('session-design-map'), true);
  jotaiStore.set(sessionPendingPromptAtom('session-rive-intake'), true);
  jotaiStore.set(sessionUnreadAtom('session-runtime-health'), true);

  return jotaiStore;
}

function useInputDriver(rootRef: React.RefObject<HTMLElement | null>, driver?: SearchDriver) {
  useEffect(() => {
    if (!driver) return;

    const timer = window.setTimeout(() => {
      const input = rootRef.current?.querySelector<HTMLInputElement>(
        `[data-testid="${driver.testId}"]`
      );
      if (!input) return;

      const valueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;
      valueSetter?.call(input, driver.value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, driver.delay ?? 180);

    return () => window.clearTimeout(timer);
  }, [driver, rootRef]);
}

function QuickOpenPreviewFrame({
  children,
  driver,
  label,
  status,
}: {
  children: ReactNode;
  driver?: SearchDriver;
  label: string;
  status: string;
}) {
  const frameRef = useRef<HTMLElement | null>(null);
  useInputDriver(frameRef, driver);

  return (
    <article
      ref={frameRef}
      className="smarty-quick-open-preview-frame"
      data-component="QuickOpenPreviewFrame"
    >
      <header className="smarty-quick-open-preview-header">
        <span>{label}</span>
        <strong>{status}</strong>
      </header>
      <div className="smarty-quick-open-preview-viewport">
        {children}
      </div>
    </article>
  );
}

function QuickOpenStoryProvider({
  apiScenario,
  children,
}: {
  apiScenario?: QuickOpenStoryApiScenario;
  children: ReactNode;
}) {
  installQuickOpenStoryApi(apiScenario);
  const jotaiStore = useMemo(
    () => createQuickOpenStoryStore(apiScenario),
    [apiScenario]
  );

  return <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>;
}

function QuickOpenShell({
  apiScenario,
  children,
  label,
  layout,
  motion,
}: {
  apiScenario?: QuickOpenStoryApiScenario;
  children: ReactNode;
  label: string;
  layout?: 'compact';
  motion?: 'reduced';
}) {
  installQuickOpenStoryApi(apiScenario);

  return (
    <QuickOpenStoryProvider apiScenario={apiScenario}>
      <main className="smarty-storybook-canvas">
        <section
          className={`smarty-storybook-surface smarty-quick-open-lab-surface smarty-motion-scope ${
            layout === 'compact' ? 'smarty-quick-open-lab-surface-compact' : ''
          }`}
          data-component="QuickOpenDesignWorkflow"
          data-layout={layout ?? 'default'}
          data-motion={motion}
          data-testid="quick-open-design-workflow"
        >
          <header className="smarty-storybook-meta">
            <div>
              <h1>Quick Open Slice</h1>
              <p>
                Production file, project, session, and prompt palettes with
                search, status, file-edited filtering, copy, and reduced-motion states.
              </p>
            </div>
            <span className="smarty-storybook-state-label">{label}</span>
          </header>
          {children}
        </section>
      </main>
    </QuickOpenStoryProvider>
  );
}

const noop = () => {};

const compactQuickOpenStoryApi: QuickOpenStoryApiScenario = {
  recentFiles: [
    `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/QuickOpen.tsx`,
    `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/SessionQuickOpen.tsx`,
  ],
  fileNameResults: [
    {
      path: `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/QuickOpen.tsx`,
      type: 'file',
      isFileNameMatch: true,
      matches: [],
    },
  ],
  recentWorkspaces: [
    { path: workspacePath, name: 'Smarty Code', lastOpened: Date.now() - 2 * 60 * 1000 },
  ],
  openWorkspaces: [workspacePath],
};

const emptyLoadingRecoveryStoryApi: QuickOpenStoryApiScenario = {
  contentResults: [],
  fileMentionOptions: [],
  fileNameResults: [],
  openWorkspaces: [],
  promptLoading: true,
  prompts: [],
  recentFiles: [],
  recentWorkspaces: [],
  sessionFileIds: [],
  sessions: [],
  sessionsSuccess: false,
};

const meta = {
  title: 'Design Workflow/Quick Open/Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'quick-open-palettes',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: quickOpenSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: null,
        uploadedAssetNodeId: null,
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
        '[data-testid="agent-elements-quick-open"]',
        '[data-testid="agent-elements-quick-open-input"]',
        '[data-testid="agent-elements-quick-open-results"]',
        '[data-testid="agent-elements-project-quick-open"]',
        '[data-testid="agent-elements-session-quick-open"]',
        '[data-testid="agent-elements-session-quick-open-typeahead"]',
        '[data-testid="agent-elements-prompt-quick-open"]',
        '[data-testid="agent-elements-prompt-quick-open-results"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-quick-open/quick-open-state-matrix.png',
        'output/playwright/design-iteration-quick-open/quick-open-reduced-motion.png',
        'output/playwright/design-iteration-quick-open/quick-open-compact-responsive.png',
        'output/playwright/design-iteration-quick-open/quick-open-empty-loading-recovery.png',
        'output/playwright/design-iteration-quick-open/quick-open-motion.webm',
      ],
      proofTargets: [
        'recent file palette',
        'file content search and matches',
        'project switching palette',
        'session status and file-edited filtering',
        'prompt search and copy affordance',
        'compact narrow panel width and footer overflow',
        'empty state and no-results fallback',
        'loading state for prompt history',
        'error recovery fallback after blocked palette APIs',
        'reduced motion',
        'video trace for quick-open row focus motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const QuickOpenStateMatrix: Story = {
  render: () => (
    <QuickOpenShell label="state matrix">
      <div className="smarty-quick-open-grid">
        <QuickOpenPreviewFrame label="File palette" status="recent files">
          <QuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            currentFilePath={recentFiles[0]}
            onFileSelect={noop}
            onFolderSelect={noop}
            onShowFileSessions={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame
          label="File palette"
          status="content search"
          driver={{ testId: 'agent-elements-quick-open-input', value: 'design' }}
        >
          <QuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            startInContentSearchMode={true}
            onFileSelect={noop}
            onFolderSelect={noop}
            onShowFileSessions={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame label="Project palette" status="current and open">
          <ProjectQuickOpen
            isOpen={true}
            onClose={noop}
            currentWorkspacePath={workspacePath}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame label="Session palette" status="active status">
          <SessionQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            onSwitchToPrompts={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame
          label="Session palette"
          status="@ file filter"
          driver={{ testId: 'agent-elements-session-quick-open-input', value: '@design' }}
        >
          <SessionQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            onSwitchToPrompts={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame label="Prompt palette" status="search and copy">
          <PromptQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            initialSearchQuery="design"
          />
        </QuickOpenPreviewFrame>
      </div>
    </QuickOpenShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <QuickOpenShell label="reduced motion" motion="reduced">
      <div className="smarty-quick-open-grid smarty-quick-open-grid-single">
        <QuickOpenPreviewFrame
          label="Session palette"
          status="@ file filter"
          driver={{ testId: 'agent-elements-session-quick-open-input', value: '@design' }}
        >
          <SessionQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            onSwitchToPrompts={noop}
          />
        </QuickOpenPreviewFrame>
      </div>
    </QuickOpenShell>
  ),
};

export const CompactResponsiveSnapshot: Story = {
  render: () => (
    <QuickOpenShell
      apiScenario={compactQuickOpenStoryApi}
      label="compact responsive"
      layout="compact"
    >
      <div className="smarty-quick-open-compact-strip">
        <QuickOpenPreviewFrame
          label="File palette"
          status="narrow panel"
          driver={{ testId: 'agent-elements-quick-open-input', value: 'QuickOpen' }}
        >
          <QuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onFileSelect={noop}
            onFolderSelect={noop}
            onShowFileSessions={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame
          label="Session palette"
          status="compact @ filter"
          driver={{ testId: 'agent-elements-session-quick-open-input', value: '@design' }}
        >
          <SessionQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            onSwitchToPrompts={noop}
          />
        </QuickOpenPreviewFrame>
      </div>
    </QuickOpenShell>
  ),
};

export const EmptyLoadingRecoveryState: Story = {
  render: () => (
    <QuickOpenShell
      apiScenario={emptyLoadingRecoveryStoryApi}
      label="empty, loading, recovery"
    >
      <div className="smarty-quick-open-grid">
        <QuickOpenPreviewFrame
          label="File palette"
          status="no results"
          driver={{ testId: 'agent-elements-quick-open-input', value: 'missing-token' }}
        >
          <QuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onFileSelect={noop}
            onFolderSelect={noop}
            onShowFileSessions={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame label="Project palette" status="empty">
          <ProjectQuickOpen
            isOpen={true}
            onClose={noop}
            currentWorkspacePath={workspacePath}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame
          label="Session palette"
          status="blocked API fallback"
          driver={{ testId: 'agent-elements-session-quick-open-input', value: '@missing.ts' }}
        >
          <SessionQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
            onSwitchToPrompts={noop}
          />
        </QuickOpenPreviewFrame>

        <QuickOpenPreviewFrame label="Prompt palette" status="loading">
          <PromptQuickOpen
            isOpen={true}
            onClose={noop}
            workspacePath={workspacePath}
            onSessionSelect={noop}
          />
        </QuickOpenPreviewFrame>
      </div>
    </QuickOpenShell>
  ),
};
