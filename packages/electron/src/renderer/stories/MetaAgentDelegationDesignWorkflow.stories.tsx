import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createStore, Provider } from 'jotai';
import { MetaAgentMode } from '../components/MetaAgentMode/MetaAgentMode';
import { sessionStoreAtom } from '../store';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';
const metaSessionIdPrefix = 'meta-agent-design-session';
const baseTime = Date.parse('2026-05-27T14:00:00.000Z');

const metaAgentDelegationSourceFiles = [
  'packages/electron/src/renderer/stories/MetaAgentDelegationDesignWorkflow.stories.tsx',
  'packages/electron/src/renderer/stories/metaAgentDelegationShims/SessionTranscript.tsx',
  'packages/electron/src/renderer/components/MetaAgentMode/MetaAgentMode.tsx',
  'packages/electron/src/renderer/components/MetaAgentMode/__tests__/MetaAgentMode.agent-elements.test.tsx',
  'packages/electron/.storybook/main.ts',
  'packages/electron/.storybook/preview.css',
  'forks/nimbalyst/DESIGN.md',
  'forks/nimbalyst/docs/REACT_DOM_MARKERS.md',
  'docs/design-iteration-source-map.json',
];

type ChildSessionStatus =
  | 'completed'
  | 'error'
  | 'interrupted'
  | 'running'
  | 'waiting_for_input';

interface ChildSessionFixture {
  createdAt: number;
  editedFiles: string[];
  lastActivity: number | null;
  lastResponse: string | null;
  model: string | null;
  originalPrompt: string | null;
  pendingPrompt: {
    promptId: string;
    promptType: string;
  } | null;
  provider: string;
  sessionId: string;
  status: ChildSessionStatus;
  title: string;
  tokenUsage?: {
    currentContext?: {
      contextWindow: number;
      tokens: number;
    };
    totalTokens: number;
  };
  updatedAt: number;
  worktreeId?: string | null;
}

interface DelegationVariant {
  id: string;
  label: string;
  sessions: ChildSessionFixture[];
}

const productiveDelegationSessions: ChildSessionFixture[] = [
  {
    createdAt: baseTime - 42 * 60_000,
    editedFiles: [
      'docs/design-iteration-source-map.json',
      'scripts/design-review-session.cjs',
    ],
    lastActivity: baseTime - 2 * 60_000,
    lastResponse: 'Updated the review session dashboard and verified generated JSON.',
    model: 'gpt-5-codex',
    originalPrompt: 'Refresh the review bundle and expose the next acceptance decision.',
    pendingPrompt: null,
    provider: 'openai-codex',
    sessionId: 'child-source-map',
    status: 'running',
    title: 'Source-map proof refresh',
    tokenUsage: {
      currentContext: { contextWindow: 128_000, tokens: 42_000 },
      totalTokens: 172_000,
    },
    updatedAt: baseTime - 90_000,
    worktreeId: 'design-iteration-source-map',
  },
  {
    createdAt: baseTime - 35 * 60_000,
    editedFiles: ['packages/electron/src/renderer/stories/AgentElementsMotionLab.stories.tsx'],
    lastActivity: baseTime - 6 * 60_000,
    lastResponse: null,
    model: 'claude-sonnet-4.5',
    originalPrompt: 'Check reduced-motion proof and note any animation-only states.',
    pendingPrompt: {
      promptId: 'approval-motion',
      promptType: 'approval',
    },
    provider: 'claude-agent',
    sessionId: 'child-motion-review',
    status: 'waiting_for_input',
    title: 'Motion proof review',
    tokenUsage: {
      currentContext: { contextWindow: 200_000, tokens: 95_000 },
      totalTokens: 88_000,
    },
    updatedAt: baseTime - 5 * 60_000,
    worktreeId: 'design-iteration-motion',
  },
  {
    createdAt: baseTime - 28 * 60_000,
    editedFiles: ['docs/design-iteration-workflow-ledger.md'],
    lastActivity: baseTime - 11 * 60_000,
    lastResponse: 'Ledger row added with proof artifact hashes and remaining gates.',
    model: 'local-deepagent',
    originalPrompt: 'Record the latest Figma and Storybook proof without closing taste gates.',
    pendingPrompt: null,
    provider: 'smarty-server',
    sessionId: 'child-ledger',
    status: 'completed',
    title: 'Evidence ledger update',
    tokenUsage: {
      currentContext: { contextWindow: 64_000, tokens: 21_000 },
      totalTokens: 34_000,
    },
    updatedAt: baseTime - 9 * 60_000,
    worktreeId: null,
  },
];

const escalationSessions: ChildSessionFixture[] = [
  {
    createdAt: baseTime - 54 * 60_000,
    editedFiles: ['forks/nimbalyst/packages/electron/.storybook/main.ts'],
    lastActivity: baseTime - 19 * 60_000,
    lastResponse: 'Not needed for this milestone: source mapping evidence carries the Figma-to-source path.',
    model: 'gpt-5-codex',
    originalPrompt: 'Validate the local source mapping evidence for the Figma packet node.',
    pendingPrompt: null,
    provider: 'openai-codex',
    sessionId: 'child-source-mapping',
    status: 'completed',
    title: 'Source mapping readback',
    tokenUsage: {
      currentContext: { contextWindow: 128_000, tokens: 36_000 },
      totalTokens: 71_000,
    },
    updatedAt: baseTime - 18 * 60_000,
    worktreeId: 'design-iteration-figma',
  },
  {
    createdAt: baseTime - 47 * 60_000,
    editedFiles: [],
    lastActivity: baseTime - 21 * 60_000,
    lastResponse: null,
    model: 'gpt-5.5-xhigh',
    originalPrompt: 'Attack the delegated proxy acceptance claim before the parent changes acceptance state.',
    pendingPrompt: {
      promptId: 'delegated-proxy-review',
      promptType: 'review findings',
    },
    provider: 'openai-codex',
    sessionId: 'child-human-review',
    status: 'waiting_for_input',
    title: 'Delegated proxy reviewer lane',
    tokenUsage: {
      currentContext: { contextWindow: 200_000, tokens: 12_000 },
      totalTokens: 19_000,
    },
    updatedAt: baseTime - 17 * 60_000,
    worktreeId: null,
  },
  {
    createdAt: baseTime - 30 * 60_000,
    editedFiles: ['packages/electron/src/renderer/stories/RiveAuthoredAnimationDesignWorkflow.stories.tsx'],
    lastActivity: baseTime - 12 * 60_000,
    lastResponse: 'Stopped before recording product approval because no .riv asset has been accepted.',
    model: 'local-deepagent',
    originalPrompt: 'Prepare Rive asset intake without pretending the asset has been approved.',
    pendingPrompt: null,
    provider: 'smarty-server',
    sessionId: 'child-rive-intake',
    status: 'interrupted',
    title: 'Rive asset intake',
    tokenUsage: {
      currentContext: { contextWindow: 64_000, tokens: 31_000 },
      totalTokens: 46_000,
    },
    updatedAt: baseTime - 12 * 60_000,
    worktreeId: null,
  },
];

const delegationVariants: DelegationVariant[] = [
  {
    id: 'productive',
    label: 'Productive delegation',
    sessions: productiveDelegationSessions,
  },
  {
    id: 'escalation',
    label: 'Escalation and blocked lanes',
    sessions: escalationSessions,
  },
  {
    id: 'empty',
    label: 'No delegated sessions yet',
    sessions: [],
  },
];

function installMetaAgentDelegationStoryApi(variant: DelegationVariant) {
  if (typeof window === 'undefined') return;

  const storyWindow = window as typeof window & {
    __metaAgentDelegationSessions?: Record<string, ChildSessionFixture[]>;
    electronAPI?: any;
  };
  const variantMetaSessionId = `${metaSessionIdPrefix}-${variant.id}`;

  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  storyWindow.__metaAgentDelegationSessions = {
    ...storyWindow.__metaAgentDelegationSessions,
    [variantMetaSessionId]: variant.sessions,
  };

  storyWindow.electronAPI = {
    ...storyWindow.electronAPI,
    invoke: async (channel: string, ...args: unknown[]) => {
      if (channel === 'meta-agent:list-spawned-sessions') {
        const sessionId = typeof args[0] === 'string' ? args[0] : variantMetaSessionId;
        return {
          success: true,
          sessions: storyWindow.__metaAgentDelegationSessions?.[sessionId] ?? [],
        };
      }
      if (channel === 'sessions:update-metadata') {
        return { success: true };
      }
      if (channel === 'sessions:list') {
        return {
          success: true,
          sessions: [
            {
              agentRole: 'meta-agent',
              id: variantMetaSessionId,
              isArchived: false,
              title: 'Smarty Code design conductor',
              updatedAt: baseTime,
            },
          ],
        };
      }
      return { success: true };
    },
  };
}

function createMetaAgentStoryStore(variant: DelegationVariant) {
  installMetaAgentDelegationStoryApi(variant);

  const jotaiStore = createStore();
  const variantMetaSessionId = `${metaSessionIdPrefix}-${variant.id}`;

  jotaiStore.set(sessionStoreAtom(variantMetaSessionId), {
    createdAt: baseTime - 60 * 60_000,
    id: variantMetaSessionId,
    isArchived: false,
    messages: [],
    metadata: { agentRole: 'meta-agent', sessionStatus: 'running' },
    mode: 'agent',
    model: 'gpt-5-codex',
    provider: 'openai-codex',
    title: 'Smarty Code design conductor',
    updatedAt: baseTime,
    workspaceId: workspacePath,
  } as any);

  for (const session of variant.sessions) {
    jotaiStore.set(sessionStoreAtom(session.sessionId), {
      createdAt: session.createdAt,
      id: session.sessionId,
      isArchived: false,
      messages: [],
      metadata: {
        currentTeammates: [],
        sessionStatus: session.status,
      },
      mode: 'agent',
      model: session.model,
      provider: session.provider,
      title: session.title,
      tokenUsage: session.tokenUsage,
      updatedAt: session.updatedAt,
      workspaceId: workspacePath,
      worktreeId: session.worktreeId,
    } as any);
  }

  return jotaiStore;
}

const meta = {
  title: 'Design Workflow/Meta Agent/Delegation Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'meta-agent-delegation',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: metaAgentDelegationSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        deferredReason: 'Local Storybook proof added first; Figma packet surface can be attached after Paul/reviewer selects this delegated-agent slice for canvas iteration.',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      selectors: [
        '[data-testid="agent-elements-meta-agent-mode"]',
        '[data-testid="agent-elements-meta-agent-dashboard"]',
        '[data-testid="agent-elements-meta-agent-summary"]',
        '[data-testid="meta-agent-child-card"]',
        '[data-testid="agent-elements-meta-agent-status-pill"]',
        '[data-testid="agent-elements-meta-agent-timeline"]',
        '[data-testid="meta-agent-gantt-row"]',
        '[data-testid="meta-agent-transcript-shim"]',
        '[data-testid="meta-agent-delegation-stress"]',
        '[data-testid="meta-agent-delegation-motion-trace"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-state-matrix.png',
        'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-timeline.png',
        'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-reduced-motion.png',
        'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-compact-loading-overflow.png',
        'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-motion-trace.webm',
      ],
      proofTargets: [
        'productive delegation dashboard',
        'blocked review and credential lanes',
        'empty delegated queue',
        'timeline overlay with token aggregation',
        'compact viewport child-session supervision',
        'loading progress while delegated sessions refresh',
        'long worktree and proof path overflow stress',
        'motion video trace',
        'reduced motion',
      ],
      storybookIsolation: 'Renders production MetaAgentMode with a Storybook-only transcript shim and deterministic child-session fixtures.',
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function MetaAgentDelegationSurface({
  children,
  label,
  layout,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  layout?: 'compact';
  scopeMotion?: 'reduced';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-meta-agent-delegation-lab-surface smarty-motion-scope"
        data-component="MetaAgentDelegationDesignWorkflow"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="meta-agent-delegation-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Meta Agent Delegation Slice</h1>
            <p>
              Production MetaAgentMode mapped to delegated child sessions,
              waiting-for-input escalation, timeline proof, source selectors,
              and review-gate non-completion states.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function MetaAgentFrame({
  autoOpenTimeline = false,
  variant,
}: {
  autoOpenTimeline?: boolean;
  variant: DelegationVariant;
}) {
  const jotaiStore = useMemo(() => createMetaAgentStoryStore(variant), [variant]);
  const variantMetaSessionId = `${metaSessionIdPrefix}-${variant.id}`;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!autoOpenTimeline) return undefined;
    const timeoutId = window.setTimeout(() => {
      rootRef.current?.querySelector<HTMLButtonElement>('[data-testid="meta-agent-open-timeline"]')?.click();
    }, 120);
    return () => window.clearTimeout(timeoutId);
  }, [autoOpenTimeline]);

  return (
    <article className="smarty-meta-agent-delegation-review-frame" data-component="MetaAgentDelegationReviewFrame">
      <div className="smarty-meta-agent-delegation-review-label">{variant.label}</div>
      <div ref={rootRef} className="smarty-meta-agent-delegation-viewport">
        <Provider store={jotaiStore}>
          <MetaAgentMode
            workspacePath={workspacePath}
            isActive
            sessionId={variantMetaSessionId}
            onOpenSessionInAgent={() => {}}
          />
        </Provider>
      </div>
    </article>
  );
}

function MetaAgentMatrix({ variants = delegationVariants }: { variants?: DelegationVariant[] }) {
  return (
    <div className="smarty-meta-agent-delegation-grid">
      {variants.map((variant) => (
        <MetaAgentFrame key={variant.id} variant={variant} />
      ))}
    </div>
  );
}

function MetaAgentStressStates() {
  const longProofPath = 'forks/nimbalyst/output/design-review-bundle/review-session.html?surface=meta-agent-delegation&artifact=delegated-session-supervision-worktree-overflow';

  return (
    <div className="smarty-meta-agent-delegation-stress-grid" data-testid="meta-agent-delegation-stress">
      <MetaAgentFrame variant={delegationVariants[0]} />
      <div className="smarty-meta-agent-delegation-status-grid">
        <article className="smarty-meta-agent-delegation-status-card" data-status="loading">
          <span className="smarty-meta-agent-delegation-progress-dot" />
          <div>
            <strong>Refreshing delegated-session inventory</strong>
            <p>Child sessions, token totals, and pending prompts stay visible while the list updates.</p>
          </div>
        </article>
        <article className="smarty-meta-agent-delegation-status-card" data-status="long">
          <strong>Long proof path remains readable</strong>
          <code>{longProofPath}</code>
        </article>
      </div>
    </div>
  );
}

function MetaAgentMotionTrace() {
  return (
    <div className="smarty-meta-agent-delegation-motion-grid" data-testid="meta-agent-delegation-motion-trace">
      <MetaAgentFrame autoOpenTimeline variant={delegationVariants[0]} />
      <article className="smarty-meta-agent-delegation-motion-card">
        <span className="smarty-meta-agent-delegation-progress-dot" />
        <div>
          <strong>Delegation timeline motion trace</strong>
          <p>
            Timeline opening, running status pulse, and progress affordances are
            captured as reviewable local motion proof.
          </p>
        </div>
      </article>
    </div>
  );
}

export const DelegationStateMatrix: Story = {
  render: () => (
    <MetaAgentDelegationSurface label="State matrix">
      <MetaAgentMatrix />
    </MetaAgentDelegationSurface>
  ),
};

export const TimelineOverlay: Story = {
  render: () => (
    <MetaAgentDelegationSurface label="Timeline overlay">
      <MetaAgentFrame autoOpenTimeline variant={delegationVariants[0]} />
    </MetaAgentDelegationSurface>
  ),
};

export const CompactLoadingOverflowReview: Story = {
  render: () => (
    <MetaAgentDelegationSurface label="Compact loading overflow" layout="compact">
      <MetaAgentStressStates />
    </MetaAgentDelegationSurface>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <MetaAgentDelegationSurface label="Motion trace">
      <MetaAgentMotionTrace />
    </MetaAgentDelegationSurface>
  ),
};

export const ReducedMotionSnapshot: Story = {
  globals: {
    motion: 'reduced',
  },
  render: () => (
    <MetaAgentDelegationSurface label="Reduced motion" scopeMotion="reduced">
      <MetaAgentMatrix variants={[delegationVariants[1]]} />
    </MetaAgentDelegationSurface>
  ),
};
