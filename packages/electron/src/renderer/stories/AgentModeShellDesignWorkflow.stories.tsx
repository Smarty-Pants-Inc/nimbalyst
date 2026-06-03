import React, { type ReactNode, useMemo } from 'react';
import { createStore, Provider } from 'jotai';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgentWorkstreamPanel } from '../components/AgentMode/AgentWorkstreamPanel';
import {
  sessionProcessingAtom,
  sessionRegistryAtom,
  sessionStoreAtom,
} from '../store';
import { activeWorkspacePathAtom } from '../store/atoms/openProjects';
import { agentModeLayoutAtomFamily } from '../store/atoms/agentMode';
import {
  initWorkstreamState,
  workstreamStateAtom,
  workstreamStatesLoadedAtom,
  type WorkstreamLayoutMode,
} from '../store/atoms/workstreamState';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';
const worktreePath = `${workspacePath}/.worktrees/design-shell`;

const agentModeShellSourceFiles = [
  'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx',
  'packages/electron/src/renderer/components/AgentMode/WorkstreamEditorTabs.tsx',
  'packages/electron/src/renderer/components/AgentMode/WorkstreamSessionTabs.tsx',
  'packages/electron/src/renderer/components/AgentMode/FilesEditedSidebar.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/LayoutControls.tsx',
  'packages/electron/src/renderer/components/AgentMode/__tests__/AgentWorkstreamPanel.agent-elements.test.tsx',
  'packages/electron/src/renderer/stories/AgentModeShellDesignWorkflow.stories.tsx',
  'docs/design-iteration-source-map.json',
];

interface ShellVariant {
  id: string;
  label: string;
  layoutMode: WorkstreamLayoutMode;
  sidebarVisible: boolean;
  splitRatio: number;
  hasOpenFiles: boolean;
  isProcessing?: boolean;
  filesEditedWidth?: number;
  frameClassName?: string;
  sessionIds?: string[];
  tags: string[];
  activeSessionId: string | null;
}

const defaultSessionIds = ['agent-shell-alpha', 'agent-shell-beta', 'agent-shell-gamma'];

const shellVariants: ShellVariant[] = [
  {
    id: 'split',
    label: 'Split shell with review sidebar',
    layoutMode: 'split',
    sidebarVisible: true,
    splitRatio: 0.42,
    hasOpenFiles: true,
    isProcessing: true,
    tags: ['design', 'figma', 'proof'],
    activeSessionId: 'agent-shell-alpha',
  },
  {
    id: 'transcript',
    label: 'Transcript-first supervision',
    layoutMode: 'transcript',
    sidebarVisible: true,
    splitRatio: 0.5,
    hasOpenFiles: false,
    tags: ['review', 'local-first'],
    activeSessionId: 'agent-shell-beta',
  },
  {
    id: 'editor',
    label: 'Editor-focused handoff',
    layoutMode: 'editor',
    sidebarVisible: false,
    splitRatio: 0.68,
    hasOpenFiles: true,
    tags: ['source-map', 'motion'],
    activeSessionId: 'agent-shell-gamma',
  },
];

const compactOverflowVariants: ShellVariant[] = [
  {
    id: 'compact-overflow',
    label: 'Compact responsive shell with long source paths',
    layoutMode: 'split',
    sidebarVisible: true,
    splitRatio: 0.46,
    hasOpenFiles: true,
    isProcessing: true,
    filesEditedWidth: 220,
    frameClassName: 'smarty-agent-mode-shell-compact-frame',
    tags: [
      'design-iteration',
      'source-map-overflow',
      'figma-packet-proof',
      'agent-mode-shell-long-path-review',
    ],
    sessionIds: ['agent-shell-long-overflow', 'agent-shell-loading'],
    activeSessionId: 'agent-shell-long-overflow',
  },
  {
    id: 'wide-overflow',
    label: 'Wide shell with tag and file overflow',
    layoutMode: 'editor',
    sidebarVisible: true,
    splitRatio: 0.7,
    hasOpenFiles: true,
    tags: [
      'long-source-map',
      'coverage-gap-closure',
      'reduced-motion-proof',
      'chromatic-stale-baseline',
      'agent-handoff-packet',
      'figma-code-connect-equivalent',
    ],
    sessionIds: ['agent-shell-long-overflow', 'agent-shell-gamma'],
    activeSessionId: 'agent-shell-long-overflow',
  },
];

const emptyLoadingErrorVariants: ShellVariant[] = [
  {
    id: 'empty',
    label: 'Empty workstream',
    layoutMode: 'transcript',
    sidebarVisible: true,
    splitRatio: 0.5,
    hasOpenFiles: false,
    tags: ['empty', 'no-sessions'],
    sessionIds: [],
    activeSessionId: null,
  },
  {
    id: 'loading',
    label: 'Loading and streaming',
    layoutMode: 'split',
    sidebarVisible: true,
    splitRatio: 0.44,
    hasOpenFiles: true,
    isProcessing: true,
    tags: ['loading', 'progress', 'streaming'],
    sessionIds: ['agent-shell-loading'],
    activeSessionId: 'agent-shell-loading',
  },
  {
    id: 'error-recovery',
    label: 'Error recovery',
    layoutMode: 'transcript',
    sidebarVisible: true,
    splitRatio: 0.5,
    hasOpenFiles: false,
    tags: ['error', 'recovery', 'blocked'],
    sessionIds: ['agent-shell-error'],
    activeSessionId: 'agent-shell-error',
  },
];

function installAgentModeShellStoryApi() {
  if (typeof document === 'undefined') return;

  const browserGlobal = globalThis as any;

  if (!browserGlobal.ResizeObserver) {
    browserGlobal.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  browserGlobal.electronAPI = {
    ...browserGlobal.electronAPI,
    invoke: async (channel: string) => {
      if (channel === 'workspace:get-state') {
        return {
          workstreamStates: {},
          workstreamEditorStates: {},
        };
      }
      if (channel === 'sessions:update-metadata') {
        return { success: true };
      }
      if (channel === 'worktree:get') {
        return {
          success: true,
          worktree: { id: 'worktree-design-shell', path: worktreePath },
        };
      }
      if (channel === 'workspace:update-state') {
        return { success: true };
      }
      return { success: true };
    },
    terminal: {
      create: async () => ({ success: true, terminalId: 'terminal-design-shell' }),
      setActive: async () => ({ success: true }),
    },
  };

  initWorkstreamState(workspacePath);
}

function createShellStore(variant: ShellVariant) {
  installAgentModeShellStoryApi();

  const store = createStore();
  const workstreamId = `agent-mode-shell-${variant.id}`;
  const sessions = variant.sessionIds ?? defaultSessionIds;
  const now = Date.parse('2026-05-27T10:00:00.000Z');

  store.set(activeWorkspacePathAtom, workspacePath);
  store.set(agentModeLayoutAtomFamily(workspacePath), {
    sessionHistoryLayout: {
      width: 248,
      collapsed: false,
      collapsedGroups: [],
      sortOrder: 'updated',
      viewMode: 'list',
    },
    filesEditedWidth: variant.filesEditedWidth ?? 292,
    todoPanelCollapsed: false,
    teammatePanelCollapsed: false,
    agentPanelCollapsed: false,
    trackerPanelCollapsed: false,
  });
  store.set(workstreamStatesLoadedAtom, true);
  store.set(sessionRegistryAtom, new Map([
    [workstreamId, {
      id: workstreamId,
      title: 'Smarty Code design iteration',
      createdAt: now - 60_000,
      updatedAt: now,
      workspaceId: workspacePath,
      parentSessionId: null,
      childCount: sessions.length,
      provider: 'openai-codex',
      model: 'gpt-5.5',
      tags: variant.tags,
      worktreeId: 'worktree-design-shell',
    }],
    ...sessions.map((sessionId, index) => [sessionId, {
      id: sessionId,
      title: ['Design packet wiring', 'Motion token pass', 'Figma packet upload'][index],
      createdAt: now + index,
      updatedAt: now + index,
      workspaceId: workspacePath,
      parentSessionId: workstreamId,
      childCount: 0,
      provider: index === 2 ? 'anthropic' : 'openai-codex',
      model: index === 2 ? 'claude-sonnet-4.5' : 'gpt-5.5',
      tags: variant.tags.slice(0, 2),
      worktreeId: 'worktree-design-shell',
      uncommittedCount: index === 0 ? 3 : 0,
    }] as const),
  ] as any));

  store.set(sessionStoreAtom(workstreamId), {
    id: workstreamId,
    title: 'Smarty Code design iteration',
    createdAt: now,
    updatedAt: now,
    workspaceId: workspacePath,
    parentSessionId: null,
    provider: 'openai-codex',
    model: 'gpt-5.5',
    mode: 'agent',
    isArchived: false,
    worktreeId: 'worktree-design-shell',
    metadata: {},
  } as any);

  store.set(sessionProcessingAtom(workstreamId), Boolean(variant.isProcessing));

  for (const [index, sessionId] of sessions.entries()) {
    const isAnthropic = sessionId === 'agent-shell-gamma' || sessionId === 'agent-shell-error';
    const isLoading = sessionId === 'agent-shell-loading' || Boolean(variant.isProcessing && index === 0);
    store.set(sessionStoreAtom(sessionId), {
      id: sessionId,
      title: sessionId,
      createdAt: now,
      updatedAt: now,
      workspaceId: workspacePath,
      parentSessionId: workstreamId,
      provider: isAnthropic ? 'anthropic' : 'openai-codex',
      model: isAnthropic ? 'claude-sonnet-4.5' : 'gpt-5.5',
      mode: 'agent',
      isArchived: false,
      worktreeId: 'worktree-design-shell',
      metadata: {
        sessionStatus: isLoading ? 'running' : sessionId === 'agent-shell-error' ? 'blocked' : 'idle',
      },
    } as any);
    store.set(sessionProcessingAtom(sessionId), isLoading);
  }

  store.set(workstreamStateAtom(workstreamId), {
    id: workstreamId,
    type: 'worktree',
    childSessionIds: sessions,
    activeChildId: variant.activeSessionId,
    worktreeId: 'worktree-design-shell',
    worktreePath,
    layoutMode: variant.layoutMode,
    splitRatio: variant.splitRatio,
    filesSidebarVisible: variant.sidebarVisible,
    openFilePaths: variant.hasOpenFiles
      ? [
          `${workspacePath}/packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx`,
          `${workspacePath}/docs/design-iteration-source-map.json`,
        ]
      : [],
    activeFilePath: variant.hasOpenFiles
      ? `${workspacePath}/packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx`
      : null,
    stagedFiles: [],
    commitMessage: '',
    activeProposalId: null,
    fileScopeMode: 'all-changes',
  });

  return { store, workstreamId };
}

const meta = {
  title: 'Design Workflow/Agent Mode/Shell Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'agent-mode-shell',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: agentModeShellSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '28:2',
        uploadedAssetNodeId: '27:2',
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
        '[data-testid="agent-elements-agent-workstream-panel"]',
        '[data-testid="workstream-execution-context"]',
        '[data-testid="agent-elements-agent-workstream-editor-area"]',
        '[data-testid="agent-elements-agent-workstream-session-area"]',
        '[data-testid="agent-elements-agent-workstream-sidebar-resizer"]',
        '[data-testid="agent-elements-agent-mode-files-edited-sidebar"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-state-matrix.png',
        'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-reduced-motion.png',
        'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-compact-overflow.png',
        'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-empty-loading-error.png',
        'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-motion.webm',
      ],
      proofTargets: [
        'split mode with editor, transcript, and files sidebar',
        'transcript-first supervision',
        'editor-focused handoff',
        'compact responsive shell width',
        'long path and tag overflow',
        'empty workstream state',
        'loading and progress streaming state',
        'error recovery blocked state',
        'motion video',
        'reduced motion',
      ],
      storybookIsolation: 'Renders production AgentWorkstreamPanel shell with Storybook-only child shims for editor, session, and files interiors.',
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function AgentModeShellSurface({
  children,
  label,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  scopeMotion?: 'reduced';
}) {
  installAgentModeShellStoryApi();

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-agent-mode-shell-lab-surface smarty-motion-scope"
        data-component="AgentModeShellDesignWorkflow"
        data-motion={scopeMotion}
        data-testid="agent-mode-shell-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Agent Mode Shell Slice</h1>
            <p>
              Production AgentWorkstreamPanel shell mapped to editor, transcript,
              Files Edited, layout controls, source selectors, and Figma packet
              metadata.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function AgentModeShellFrame({ variant }: { variant: ShellVariant }) {
  const { store, workstreamId } = useMemo(() => createShellStore(variant), [variant]);

  return (
    <article
      className={[
        'smarty-agent-mode-shell-review-frame',
        variant.frameClassName,
      ].filter(Boolean).join(' ')}
      data-component="AgentModeShellReviewFrame"
    >
      <div className="smarty-agent-mode-shell-review-label">{variant.label}</div>
      <div className="smarty-agent-mode-shell-viewport">
        <Provider store={store}>
          <AgentWorkstreamPanel
            workspacePath={workspacePath}
            workstreamId={workstreamId}
            workstreamType="worktree"
            onFileOpen={async () => {}}
            onAddSessionToWorktree={async () => {}}
            onCreateWorktreeSession={async () => 'agent-shell-delta'}
            onWorktreeArchived={() => {}}
            isGitRepo
            onSwitchToAgentMode={() => {}}
            onOpenSessionInChat={() => {}}
          />
        </Provider>
      </div>
    </article>
  );
}

function AgentModeShellMatrix({ variants = shellVariants }: { variants?: ShellVariant[] }) {
  return (
    <div className="smarty-agent-mode-shell-grid">
      {variants.map((variant) => (
        <AgentModeShellFrame key={variant.id} variant={variant} />
      ))}
    </div>
  );
}

export const AgentModeShellStateMatrix: Story = {
  render: () => (
    <AgentModeShellSurface label="State matrix">
      <AgentModeShellMatrix />
    </AgentModeShellSurface>
  ),
};

export const CompactOverflowReview: Story = {
  render: () => (
    <AgentModeShellSurface label="Compact and overflow">
      <div className="smarty-agent-mode-shell-stress-grid">
        {compactOverflowVariants.map((variant) => (
          <AgentModeShellFrame key={variant.id} variant={variant} />
        ))}
      </div>
    </AgentModeShellSurface>
  ),
};

export const EmptyLoadingErrorRecovery: Story = {
  render: () => (
    <AgentModeShellSurface label="Empty, loading, and error recovery">
      <div className="smarty-agent-mode-shell-state-grid">
        {emptyLoadingErrorVariants.map((variant) => (
          <AgentModeShellFrame key={variant.id} variant={variant} />
        ))}
      </div>
    </AgentModeShellSurface>
  ),
};

export const ReducedMotionSnapshot: Story = {
  globals: {
    motion: 'reduced',
  },
  render: () => (
    <AgentModeShellSurface label="Reduced motion" scopeMotion="reduced">
      <AgentModeShellMatrix variants={[shellVariants[0]]} />
    </AgentModeShellSurface>
  ),
};
