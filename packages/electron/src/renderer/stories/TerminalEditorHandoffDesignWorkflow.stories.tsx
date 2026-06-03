import React, { type ReactNode } from 'react';
import { Provider } from 'jotai';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MaterialSymbol } from '@nimbalyst/runtime';
import { store } from '@nimbalyst/runtime/store';
import { MonacoDiffApprovalBar } from '../components/MonacoDiffApprovalBar';
import { TerminalBottomPanel } from '../components/TerminalBottomPanel';
import { TerminalTab } from '../components/TerminalBottomPanel/TerminalTab';
import {
  activeTerminalIdAtom,
  terminalCommandRunningAtom,
  terminalListAtom,
  terminalPanelHeightAtom,
  terminalPanelHydratedAtom,
  terminalPanelVisibleAtom,
  type TerminalInstance,
} from '../store/atoms/terminals';
import { selectedWorkstreamAtom, sessionStoreAtom } from '../store/atoms/sessions';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';
const worktreePath = `${workspacePath}/.worktrees/terminal-editor-handoff`;
const workstreamId = 'terminal-editor-handoff-workstream';
const activeWorktreeId = 'worktree-terminal-editor-handoff';
const now = Date.parse('2026-05-27T14:00:00.000Z');

const terminals: TerminalInstance[] = [
  {
    id: 'handoff-terminal-main',
    title: 'Design Lab',
    shellName: 'zsh',
    shellPath: '/bin/zsh',
    cwd: workspacePath,
    createdAt: now - 90_000,
    lastActiveAt: now - 8_000,
  },
  {
    id: 'handoff-terminal-worktree',
    title: 'Worktree',
    shellName: 'zsh',
    shellPath: '/bin/zsh',
    cwd: worktreePath,
    worktreeId: activeWorktreeId,
    worktreeName: 'terminal-editor-handoff',
    createdAt: now - 70_000,
    lastActiveAt: now - 2_000,
  },
  {
    id: 'handoff-terminal-logs',
    title: 'Proof logs',
    shellName: 'bash',
    shellPath: '/bin/bash',
    cwd: `${workspacePath}/forks/nimbalyst/output/design-lab/agent-elements-running-app`,
    createdAt: now - 40_000,
    lastActiveAt: now - 20_000,
  },
];

const longTerminalPath = `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/TerminalBottomPanel/terminal-editor-handoff-proof-with-a-long-local-first-worktree-path`;

const longTerminals: TerminalInstance[] = [
  {
    id: 'handoff-terminal-long-main',
    title: 'Long design proof terminal',
    shellName: 'zsh',
    shellPath: '/bin/zsh',
    cwd: longTerminalPath,
    worktreeId: activeWorktreeId,
    worktreeName: 'terminal-editor-handoff-with-long-branch-name-and-proof-artifacts',
    createdAt: now - 120_000,
    lastActiveAt: now - 4_000,
  },
  {
    id: 'handoff-terminal-error',
    title: 'PTY recovery',
    shellName: 'zsh',
    shellPath: '/bin/zsh',
    cwd: `${workspacePath}/forks/nimbalyst/output/playwright/design-iteration-terminal-editor-handoff-lab`,
    createdAt: now - 84_000,
    lastActiveAt: now - 14_000,
  },
];

type TerminalStoryState = {
  activeTerminalId?: string;
  height?: number;
  runningIds?: string[];
  terminals: TerminalInstance[];
};

const defaultStoryState: TerminalStoryState = {
  activeTerminalId: 'handoff-terminal-worktree',
  height: 262,
  runningIds: ['handoff-terminal-worktree'],
  terminals,
};

const terminalEditorHandoffSourceFiles = [
  'packages/electron/src/renderer/components/TerminalBottomPanel/TerminalBottomPanel.tsx',
  'packages/electron/src/renderer/components/TerminalBottomPanel/TerminalTab.tsx',
  'packages/electron/src/renderer/components/Terminal/TerminalPanel.tsx',
  'packages/electron/src/renderer/components/MonacoDiffApprovalBar/MonacoDiffApprovalBar.tsx',
  'packages/electron/src/renderer/components/AgentMode/WorkstreamEditorTabs.tsx',
  'packages/electron/src/renderer/components/TabEditor/UnifiedEditorHeaderBar.tsx',
  'packages/electron/src/renderer/components/TerminalBottomPanel/__tests__/TerminalBottomPanel.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/TerminalBottomPanel/__tests__/TerminalTabContextMenu.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/MonacoDiffApprovalBar/__tests__/MonacoDiffApprovalBar.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/TabEditor/__tests__/UnifiedEditorHeaderBar.agent-elements.test.tsx',
  'packages/electron/src/renderer/stories/terminalEditorHandoffShims/TerminalPanel.tsx',
  'packages/electron/.storybook/main.ts',
  'packages/electron/.storybook/preview.css',
  'docs/EDITOR_STATE.md',
  'docs/EDITOR_E2E_TESTING.md',
  'docs/design-iteration-source-map.json',
];

function installTerminalEditorHandoffStoryState(state: TerminalStoryState = defaultStoryState) {
  if (typeof window === 'undefined') return;

  const browserGlobal = globalThis as any;

  browserGlobal.electronAPI = {
    ...browserGlobal.electronAPI,
    invoke: async (channel: string) => {
      if (channel === 'workspace:get-state') {
        return { workstreamEditorStates: {} };
      }
      if (channel === 'workspace:update-state') {
        return { success: true };
      }
      if (channel === 'sessions:get-by-file') {
        return [
          {
            id: 'handoff-session',
            title: 'Terminal changed editor review',
            provider: 'openai-codex',
            model: 'gpt-5.5',
            createdAt: now - 140_000,
            updatedAt: now - 50_000,
            messageCount: 12,
            worktreeId: activeWorktreeId,
            isCurrentWorkspace: true,
          },
        ];
      }
      return { success: true };
    },
    on: () => undefined,
    off: () => undefined,
    terminal: {
      getWorkspaceState: async () => ({
        terminals: Object.fromEntries(state.terminals.map((terminal) => [terminal.id, terminal])),
        activeTerminalId: state.activeTerminalId,
        tabOrder: state.terminals.map((terminal) => terminal.id),
      }),
      create: async () => ({ success: true, instance: state.terminals[0] ?? terminals[0] }),
      delete: async () => ({ success: true }),
      setActive: async () => ({ success: true }),
      setPanelVisible: async () => ({ success: true }),
      setPanelHeight: async () => ({ success: true }),
      onCommandRunning: () => () => undefined,
    },
  };

  store.set(terminalListAtom, state.terminals);
  store.set(activeTerminalIdAtom, state.activeTerminalId);
  store.set(terminalPanelVisibleAtom, true);
  store.set(terminalPanelHeightAtom, state.height ?? 262);
  store.set(terminalPanelHydratedAtom, true);
  const knownTerminals = [...terminals, ...longTerminals];
  const runningIds = new Set(state.runningIds ?? []);
  for (const terminal of knownTerminals) {
    store.set(terminalCommandRunningAtom(terminal.id), runningIds.has(terminal.id));
  }
  store.set(selectedWorkstreamAtom(workspacePath), { id: workstreamId, type: 'worktree' } as any);
  store.set(sessionStoreAtom(workstreamId), {
    id: workstreamId,
    title: 'Terminal and editor handoff',
    createdAt: now - 180_000,
    updatedAt: now,
    workspaceId: workspacePath,
    parentSessionId: null,
    provider: 'openai-codex',
    model: 'gpt-5.5',
    mode: 'agent',
    isArchived: false,
    worktreeId: activeWorktreeId,
    metadata: {},
  } as any);
}

const meta = {
  title: 'Design Workflow/Terminal and Editor/Handoff Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'terminal-editor-handoff',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: terminalEditorHandoffSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '41:2',
        uploadedAssetNodeId: '37:2',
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
        '[data-testid="terminal-editor-handoff-design-workflow"]',
        '[data-testid="agent-elements-terminal-bottom-panel"]',
        '[data-testid="agent-elements-terminal-tabs"]',
        '[data-testid="agent-elements-terminal-command-running-handoff-terminal-worktree"]',
        '[data-testid="agent-elements-monaco-diff-approval-bar"]',
        '[data-testid="terminal-editor-handoff-editor-pane"]',
        '[data-testid="agent-elements-terminal-empty"]',
        '[data-testid="terminal-editor-handoff-empty-editor-state"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-emphasis',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-state-matrix.png',
        'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-reduced-motion.png',
        'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-compact-empty-error-overflow.png',
        'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-empty-state.png',
        'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-motion.webm',
      ],
      proofTargets: [
        'terminal command running state',
        'worktree terminal focus handoff',
        'Monaco diff approval review',
        'editor source and proof status',
        'compact responsive terminal panel width',
        'empty terminal queue state',
        'blocked PTY recovery error state',
        'long workspace path and diff line overflow',
        'motion video',
        'reduced motion',
      ],
      storybookIsolation: 'Renders production TerminalBottomPanel, TerminalTab, and MonacoDiffApprovalBar with a Storybook-only TerminalPanel shim to avoid live PTY and Ghostty setup.',
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function HandoffSurface({
  children,
  label,
  scopeMotion,
  state = defaultStoryState,
}: {
  children: ReactNode;
  label: string;
  scopeMotion?: 'reduced';
  state?: TerminalStoryState;
}) {
  installTerminalEditorHandoffStoryState(state);

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-terminal-editor-handoff-lab-surface smarty-motion-scope"
        data-component="TerminalEditorHandoffDesignWorkflow"
        data-motion={scopeMotion}
        data-testid="terminal-editor-handoff-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Terminal and Editor Handoff Slice</h1>
            <p>
              Terminal execution, worktree focus, Monaco diff review, and
              editor proof status mapped to production source, selectors,
              motion tokens, and Figma packet metadata.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function TerminalTabStripPreview({
  activeId = 'handoff-terminal-worktree',
  runningIds = ['handoff-terminal-worktree'],
  storyTerminals = terminals,
}: {
  activeId?: string;
  runningIds?: string[];
  storyTerminals?: TerminalInstance[];
}) {
  const running = new Set(runningIds);

  return (
    <div className="smarty-terminal-editor-handoff-tab-strip" data-component="TerminalTabStripPreview">
      {storyTerminals.map((terminal, index) => (
        <TerminalTab
          key={terminal.id}
          terminal={terminal}
          isActive={terminal.id === activeId}
          isActiveWorktree={terminal.worktreeId === activeWorktreeId}
          terminalIndex={index}
          terminalCount={storyTerminals.length}
          isCommandRunning={running.has(terminal.id)}
          onSelect={() => {}}
          onClose={() => {}}
          onCloseOthers={() => {}}
          onCloseAll={() => {}}
          onCloseToRight={() => {}}
        />
      ))}
    </div>
  );
}

function EditorReviewPane({
  mode = 'default',
}: {
  mode?: 'default' | 'error' | 'long';
}) {
  const isError = mode === 'error';
  const isLong = mode === 'long';
  const fileName = isLong
    ? 'TerminalBottomPanelWithVeryLongEditorHandoffProofName.tsx'
    : 'TerminalBottomPanel.tsx';
  const directory = isLong
    ? 'packages/electron/src/renderer/components/TerminalBottomPanel/terminal-editor-handoff-proof/very-long-worktree-terminal-and-monaco-diff-review-path'
    : 'packages/electron/src/renderer/components/TerminalBottomPanel';
  const status = isError ? 'diff recovery' : 'pending review';
  const lines = isError
    ? [
        ['error', '001', 'PTY stream interrupted while the editor still has pending AI changes.'],
        ['context', '002', 'Terminal output remains visible so Paul can decide whether to retry, revise, or defer.'],
        ['added', '003', 'Recovery action: reopen terminal handoff proof and keep Monaco approval controls available.'],
      ]
    : isLong
      ? [
          ['context', '318', 'data-agent-elements-shell="terminal-bottom-panel"'],
          ['added', '319', 'data-testid="agent-elements-terminal-command-running-handoff-terminal-long-main"'],
          ['added', '320', 'const proofArtifactPath = "forks/nimbalyst/output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-compact-empty-error-overflow.png"'],
          ['removed', '321', 'className="rounded-md bg-white text-black with an intentionally overlong legacy styling token"'],
        ]
      : [
          ['context', '318', 'data-agent-elements-shell="terminal-bottom-panel"'],
          ['added', '319', 'data-testid="agent-elements-terminal-bottom-panel"'],
          ['added', '320', 'data-worktree-active={String(terminal.worktreeId === activeWorktreeId)}'],
          ['removed', '321', 'className="rounded-md bg-white text-black"'],
        ];

  return (
    <article
      className="smarty-terminal-editor-handoff-editor-pane"
      data-mode={mode}
      data-component="TerminalEditorHandoffEditorPane"
      data-testid="terminal-editor-handoff-editor-pane"
    >
      <MonacoDiffApprovalBar
        fileName={fileName}
        sessionInfo={{
          sessionId: 'handoff-session',
          sessionTitle: isError ? 'Terminal handoff recovery review' : 'Terminal changed editor review',
          editedAt: now - 65_000,
        }}
        onAcceptAll={() => {}}
        onRejectAll={() => {}}
        onGoToSession={() => {}}
      />
      <div className="smarty-terminal-editor-handoff-file-header">
        <div>
          <span>{directory}</span>
          <strong>{fileName}</strong>
        </div>
        <span className="smarty-terminal-editor-handoff-status" data-status={isError ? 'error' : 'review'}>
          {status}
        </span>
      </div>
      <div className="smarty-terminal-editor-handoff-code-review">
        {lines.map(([change, line, code]) => (
          <div key={`${change}-${line}`} className="smarty-terminal-editor-handoff-line" data-change={change}>
            <span>{line}</span>
            <code>{code}</code>
          </div>
        ))}
      </div>
    </article>
  );
}

function EmptyEditorState() {
  return (
    <article
      className="smarty-terminal-editor-handoff-empty-editor"
      data-component="TerminalEditorHandoffEmptyEditorState"
      data-testid="terminal-editor-handoff-empty-editor-state"
    >
      <MaterialSymbol icon="tab_close" size={18} />
      <div>
        <strong>No editor handoff selected</strong>
        <span>Open a terminal-linked source change to show Monaco review controls.</span>
      </div>
    </article>
  );
}

function HandoffStatusRail({
  items = [
    ['Terminal', 'command running in active worktree'],
    ['Editor', 'Monaco diff approval is blocking source handoff'],
    ['Figma', 'packet surface mapped to source metadata'],
    ['Proof', 'Storybook selectors and reduced motion queued'],
  ],
}: {
  items?: Array<[string, string]>;
}) {

  return (
    <aside className="smarty-terminal-editor-handoff-status-rail" data-component="TerminalEditorHandoffStatusRail">
      {items.map(([label, value]) => (
        <div key={label} className="smarty-terminal-editor-handoff-status-row">
          <MaterialSymbol icon={label === 'Proof' ? 'fact_check' : label === 'Figma' ? 'design_services' : label === 'Editor' ? 'edit_note' : 'terminal'} size={16} />
          <div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        </div>
      ))}
    </aside>
  );
}

function TerminalExecutionFrame({
  activeId = 'handoff-terminal-worktree',
  runningIds = ['handoff-terminal-worktree'],
  state = defaultStoryState,
}: {
  activeId?: string;
  runningIds?: string[];
  state?: TerminalStoryState;
}) {
  return (
    <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffTerminalFrame">
      <div className="smarty-terminal-editor-handoff-review-label">Terminal execution and worktree focus</div>
      <div className="smarty-terminal-editor-handoff-terminal-summary">
        <TerminalTabStripPreview
          activeId={activeId}
          runningIds={runningIds}
          storyTerminals={state.terminals}
        />
      </div>
      <Provider store={store}>
        <TerminalBottomPanel workspacePath={workspacePath} minHeight={150} maxHeight={360} />
      </Provider>
    </article>
  );
}

function EditorReviewFrame({ mode = 'default' }: { mode?: 'default' | 'error' | 'long' }) {
  return (
    <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffEditorFrame">
      <div className="smarty-terminal-editor-handoff-review-label">Editor review handoff</div>
      <EditorReviewPane mode={mode} />
    </article>
  );
}

function HandoffMatrix() {
  return (
    <div className="smarty-terminal-editor-handoff-grid">
      <TerminalExecutionFrame />
      <EditorReviewFrame />
      <HandoffStatusRail />
    </div>
  );
}

export const TerminalEditorHandoffStateMatrix: Story = {
  render: () => (
    <HandoffSurface label="State matrix">
      <HandoffMatrix />
    </HandoffSurface>
  ),
};

export const ReducedMotionSnapshot: Story = {
  globals: {
    motion: 'reduced',
  },
  render: () => (
    <HandoffSurface label="Reduced motion" scopeMotion="reduced">
      <HandoffMatrix />
    </HandoffSurface>
  ),
};

const compactStressState: TerminalStoryState = {
  activeTerminalId: 'handoff-terminal-long-main',
  height: 224,
  runningIds: ['handoff-terminal-long-main'],
  terminals: longTerminals,
};

const emptyStoryState: TerminalStoryState = {
  activeTerminalId: undefined,
  height: 224,
  runningIds: [],
  terminals: [],
};

function StressBridge({
  children,
  message,
  status,
}: {
  children: ReactNode;
  message: string;
  status: 'loading' | 'error' | 'empty';
}) {
  return (
    <div
      className="smarty-terminal-editor-handoff-status-bridge"
      data-component="TerminalEditorHandoffStatusBridge"
      data-status={status}
    >
      <div className="smarty-terminal-editor-handoff-status-message">
        <span>{status === 'loading' ? 'Terminal handoff in progress' : status === 'error' ? 'PTY recovery' : 'Empty handoff queue'}</span>
        <strong>{message}</strong>
      </div>
      {children}
    </div>
  );
}

export const CompactEmptyErrorOverflowState: Story = {
  render: () => (
    <HandoffSurface label="compact + recovery" state={compactStressState}>
      <div className="smarty-terminal-editor-handoff-stress-grid">
        <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffCompactFrame">
          <div className="smarty-terminal-editor-handoff-review-label">Compact terminal and long path</div>
          <div className="smarty-terminal-editor-handoff-compact-frame">
            <StressBridge
              message="A long worktree path, active command, and compact panel stay inspectable without clipping controls."
              status="loading"
            >
              <TerminalExecutionFrame
                activeId="handoff-terminal-long-main"
                runningIds={['handoff-terminal-long-main']}
                state={compactStressState}
              />
            </StressBridge>
          </div>
        </article>

        <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffErrorFrame">
          <div className="smarty-terminal-editor-handoff-review-label">Recovery and overflow review</div>
          <StressBridge
            message="Diff review remains available when terminal output reports a blocked handoff."
            status="error"
          >
            <EditorReviewPane mode="error" />
            <EditorReviewPane mode="long" />
          </StressBridge>
        </article>
      </div>
    </HandoffSurface>
  ),
};

export const EmptyTerminalQueueState: Story = {
  render: () => (
    <HandoffSurface label="empty queue" state={emptyStoryState}>
      <div className="smarty-terminal-editor-handoff-stress-grid">
        <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffEmptyTerminalFrame">
          <div className="smarty-terminal-editor-handoff-review-label">Empty terminal queue</div>
          <StressBridge
            message="The production terminal panel empty state remains clear before a handoff is started."
            status="empty"
          >
            <TerminalExecutionFrame activeId={undefined} runningIds={[]} state={emptyStoryState} />
          </StressBridge>
        </article>

        <article className="smarty-terminal-editor-handoff-review-frame" data-component="TerminalEditorHandoffEmptyEditorFrame">
          <div className="smarty-terminal-editor-handoff-review-label">No editor handoff</div>
          <StressBridge
            message="Paul sees that no terminal-linked editor review is active yet."
            status="empty"
          >
            <EmptyEditorState />
          </StressBridge>
        </article>
      </div>
    </HandoffSurface>
  ),
};
