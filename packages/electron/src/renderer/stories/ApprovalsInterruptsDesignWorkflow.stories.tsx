import { useMemo, type ReactNode } from 'react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { TranscriptViewMessage } from '@nimbalyst/runtime/ai/server/transcript';
import { interactiveWidgetHostAtom } from '@nimbalyst/runtime/store';
import {
  AskUserQuestionWidget,
  ExitPlanModeWidget,
  GitCommitConfirmationWidget,
  ToolPermissionWidget,
  type InteractiveWidgetHost,
} from '@nimbalyst/runtime/ui/AgentTranscript/components/CustomToolWidgets';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';
const sessionId = 'design-iteration-approvals';

const approvalsSourceFiles = [
  'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/ToolPermissionWidget.tsx',
  'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/AskUserQuestionWidget.tsx',
  'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/ExitPlanModeWidget.tsx',
  'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/GitCommitConfirmationWidget.tsx',
  'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/InteractiveWidgetHost.ts',
  'packages/runtime/src/store/atoms/interactiveWidgetHost.ts',
  'docs/INTERACTIVE_PROMPTS.md',
  'docs/design-iteration-source-map.json',
];

let nextMessageId = 7000;

function makeToolMessage(
  toolName: string,
  args: Record<string, unknown> = {},
  result?: unknown,
  providerToolCallId = `${toolName.toLowerCase()}-${nextMessageId}`,
): TranscriptViewMessage {
  const id = nextMessageId++;

  return {
    createdAt: new Date('2026-05-27T12:00:00.000Z'),
    id,
    sequence: id,
    subagentId: null,
    type: 'tool_call',
    toolCall: {
      arguments: args,
      description: null,
      mcpServer: null,
      mcpTool: null,
      progress: [],
      providerToolCallId,
      result: result == null
        ? undefined
        : typeof result === 'string'
          ? result
          : JSON.stringify(result),
      status: result == null ? 'running' : 'completed',
      targetFilePath: null,
      toolDisplayName: toolName,
      toolName,
    },
  };
}

function makeInteractiveHost(storySessionId: string): InteractiveWidgetHost {
  return {
    askUserQuestionCancel: async () => {},
    askUserQuestionSubmit: async () => {},
    autoCommitEnabled: false,
    exitPlanModeApprove: async () => {},
    exitPlanModeCancel: async () => {},
    exitPlanModeDeny: async () => {},
    exitPlanModeStartNewSession: async () => {},
    gitCommit: async () => ({
      commitDate: '2026-05-27T12:08:00.000Z',
      commitHash: 'd3f1a9c2',
      success: true,
    }),
    gitCommitCancel: async () => {},
    gitFileDiff: async (filePath) => ({
      isBinary: false,
      unifiedDiff: [
        `diff --git a/${filePath} b/${filePath}`,
        '+Mapped into the approvals design workflow packet.',
        '-Unmapped prompt surface.',
      ].join('\n'),
    }),
    openFile: async () => {},
    requestUserInputCancel: async () => {},
    requestUserInputSubmit: async () => {},
    setAutoCommitEnabled: () => {},
    setDiffPeekSize: () => {},
    superLoopBlockedFeedback: async () => ({ success: true }),
    toolPermissionCancel: async () => {},
    toolPermissionSubmit: async () => {},
    trackEvent: () => {},
    workspacePath,
    worktreeId: 'worktree-design-approvals',
    sessionId: storySessionId,
  };
}

function InteractiveHostProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => {
    const nextStore = createStore();
    nextStore.set(interactiveWidgetHostAtom(sessionId), makeInteractiveHost(sessionId));
    return nextStore;
  }, []);

  return <JotaiProvider store={store}>{children}</JotaiProvider>;
}

function WidgetShell({ children }: { children: ReactNode }) {
  return (
    <InteractiveHostProvider>
      <div className="smarty-approvals-widget-stack">
        {children}
      </div>
    </InteractiveHostProvider>
  );
}

function WidgetFrame({
  children,
  label,
  wide,
}: {
  children: ReactNode;
  label: string;
  wide?: boolean;
}) {
  return (
    <article
      className="smarty-approvals-review-frame"
      data-component="ApprovalsInterruptsReviewFrame"
      data-wide={wide ? 'true' : undefined}
    >
      <div className="smarty-approvals-review-label">{label}</div>
      <div className="smarty-approvals-review-surface">{children}</div>
    </article>
  );
}

function ToolPermissionStates() {
  const pendingDestructive = makeToolMessage('ToolPermission', {
    isDestructive: true,
    outsidePaths: ['/tmp/smarty-proof/delete-me'],
    pattern: 'Bash(rm:*)',
    patternDisplayName: 'rm commands',
    rawCommand: 'rm -rf /tmp/smarty-proof/delete-me',
    requestId: 'permission-delete-temp-proof',
    sensitivePaths: ['.env.local'],
    toolName: 'Bash',
    warnings: [
      'Command deletes files.',
      'Path is outside the active workspace/worktree.',
    ],
    workspacePath,
  }, undefined, 'permission-delete-temp-proof');

  const granted = makeToolMessage('ToolPermission', {
    pattern: 'Bash(npm run:*)',
    patternDisplayName: 'npm run commands',
    rawCommand: 'npm run build-storybook --workspace packages/electron',
    requestId: 'permission-storybook-build',
    toolName: 'Bash',
    workspacePath,
  }, { decision: 'allow', scope: 'session' }, 'permission-storybook-build');

  const denied = makeToolMessage('ToolPermission', {
    isDestructive: false,
    pattern: 'WebFetch(domain:example.invalid)',
    patternDisplayName: 'Fetch from example.invalid',
    rawCommand: 'https://example.invalid/private-spec',
    requestId: 'permission-denied-webfetch',
    toolName: 'WebFetch',
    workspacePath,
  }, { decision: 'deny', scope: 'once' }, 'permission-denied-webfetch');

  return (
    <WidgetShell>
      <ToolPermissionWidget
        isExpanded
        message={pendingDestructive}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <ToolPermissionWidget
        isExpanded
        message={granted}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <ToolPermissionWidget
        isExpanded
        message={denied}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
    </WidgetShell>
  );
}

function QuestionStates() {
  const pendingQuestion = makeToolMessage('AskUserQuestion', {
    questions: [
      {
        header: 'Design Gate',
        multiSelect: false,
        options: [
          {
            description: 'Treat these prompt widgets as the branch baseline.',
            label: 'Accept baseline',
          },
          {
            description: 'Keep iterating before publishing the Figma packet.',
            label: 'Iterate again',
          },
        ],
        question: 'How should this approval surface proceed?',
      },
    ],
  }, undefined, 'ask-approval-direction');

  const answeredQuestion = makeToolMessage('AskUserQuestion', {
    questions: [
      {
        header: 'Motion Review',
        multiSelect: true,
        options: [
          {
            description: 'Approval cards use tokenized entry timing.',
            label: 'Entry timing',
          },
          {
            description: 'Resolved cards stay readable with no animation dependency.',
            label: 'Reduced motion',
          },
        ],
        question: 'Which prompt states are ready for visual review?',
      },
    ],
  }, {
    answers: {
      'Which prompt states are ready for visual review?': 'Entry timing, Reduced motion',
    },
  }, 'ask-motion-review');

  return (
    <WidgetShell>
      <AskUserQuestionWidget
        isExpanded
        message={pendingQuestion}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <AskUserQuestionWidget
        isExpanded
        message={answeredQuestion}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
    </WidgetShell>
  );
}

function PlanExitStates() {
  const pendingPlan = makeToolMessage('ExitPlanMode', {
    planFilePath: 'docs/design-iteration-workflow-goal.md',
  }, undefined, 'exit-plan-design-goal');

  const approvedPlan = makeToolMessage('ExitPlanMode', {
    planFilePath: 'docs/design-iteration-workflow-goal.md',
  }, 'Approved - exited planning mode', 'exit-plan-approved');

  const deniedPlan = makeToolMessage('ExitPlanMode', {
    planFilePath: 'docs/design-iteration-workflow-rider.md',
  }, 'Denied - continue planning', 'exit-plan-denied');

  return (
    <WidgetShell>
      <ExitPlanModeWidget
        isExpanded
        message={pendingPlan}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <ExitPlanModeWidget
        isExpanded
        message={approvedPlan}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <ExitPlanModeWidget
        isExpanded
        message={deniedPlan}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
    </WidgetShell>
  );
}

function CommitStates() {
  const pendingCommit = makeToolMessage('developer_git_commit_proposal', {
    commitMessage: [
      'feat: add approvals design workflow packet',
      '',
      'Maps ToolPermission, AskUserQuestion, ExitPlanMode, and git commit prompts into Storybook and Figma proof surfaces.',
    ].join('\n'),
    filesToStage: [
      {
        path: 'packages/electron/src/renderer/stories/ApprovalsInterruptsDesignWorkflow.stories.tsx',
        status: 'added',
      },
      {
        path: 'packages/electron/.storybook/preview.css',
        status: 'modified',
      },
      {
        path: 'docs/design-iteration-source-map.json',
        status: 'modified',
      },
    ],
    reasoning: 'This commit keeps the prompt-interruption review loop traceable before broader shell states are changed.',
  }, undefined, 'git-commit-approvals-pending');

  const committed = makeToolMessage('developer_git_commit_proposal', {
    commitMessage: 'docs: record approvals prompt proof',
    filesToStage: [
      {
        path: 'docs/design-iteration-workflow-ledger.md',
        status: 'modified',
      },
    ],
  }, {
    action: 'committed',
    commitDate: '2026-05-27T12:08:00.000Z',
    commitHash: 'd3f1a9c2',
  }, 'git-commit-approvals-complete');

  return (
    <WidgetShell>
      <GitCommitConfirmationWidget
        isExpanded
        message={pendingCommit}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
      <GitCommitConfirmationWidget
        isExpanded
        message={committed}
        onToggle={() => {}}
        sessionId={sessionId}
        workspacePath={workspacePath}
      />
    </WidgetShell>
  );
}

function EmptyPromptQueueState() {
  return (
    <div
      className="smarty-approvals-empty-state"
      data-component="ApprovalsInterruptsEmptyPromptQueue"
      data-testid="approvals-interrupts-empty-state"
    >
      <div className="smarty-approvals-empty-icon" aria-hidden="true">
        0
      </div>
      <div>
        <strong>No active prompts</strong>
        <span>
          The agent can keep working until it needs a permission, answer, plan
          exit, or commit decision.
        </span>
      </div>
    </div>
  );
}

function LoadingEmptyErrorStates() {
  const pendingInstallPermission = makeToolMessage('ToolPermission', {
    isDestructive: false,
    pattern: 'Bash(npx playwright:*)',
    patternDisplayName: 'Playwright proof capture',
    rawCommand: [
      'npx playwright test packages/electron/e2e/design-iteration/approvals-interrupts.spec.ts',
      '--config packages/electron/playwright.config.ts',
      '--project chromium',
    ].join(' '),
    requestId: 'permission-approvals-proof-capture',
    toolName: 'Bash',
    workspacePath,
  }, undefined, 'permission-approvals-proof-capture');

  const failedCommit = makeToolMessage('developer_git_commit_proposal', {
    commitMessage: [
      'feat: tune approval prompt microcopy',
      '',
      'Adds compact, loading, empty, and failed recovery coverage for the approvals design workflow packet.',
    ].join('\n'),
    filesToStage: [
      {
        path: 'packages/runtime/src/ui/AgentTranscript/components/CustomToolWidgets/GitCommitConfirmationWidget.tsx',
        status: 'modified',
      },
      {
        path: 'packages/electron/src/renderer/stories/ApprovalsInterruptsDesignWorkflow.stories.tsx',
        status: 'modified',
      },
      {
        path: 'docs/design-iteration-source-map.json',
        status: 'modified',
      },
    ],
    reasoning: 'This commit is blocked until Paul decides whether the compact prompt surface is ready.',
  }, {
    action: 'error',
    error: 'Commit blocked: proof video is missing from the approvals surface packet.',
    status: 'failed',
  }, 'git-commit-approvals-error');

  return (
    <div className="smarty-approvals-compact-grid">
      <WidgetFrame label="Compact loading prompt">
        <WidgetShell>
          <ToolPermissionWidget
            isExpanded
            message={pendingInstallPermission}
            onToggle={() => {}}
            sessionId={sessionId}
            workspacePath={workspacePath}
          />
        </WidgetShell>
      </WidgetFrame>
      <WidgetFrame label="Empty prompt queue">
        <EmptyPromptQueueState />
      </WidgetFrame>
      <WidgetFrame label="Error recovery" wide>
        <WidgetShell>
          <GitCommitConfirmationWidget
            isExpanded
            message={failedCommit}
            onToggle={() => {}}
            sessionId={sessionId}
            workspacePath={workspacePath}
          />
        </WidgetShell>
      </WidgetFrame>
    </div>
  );
}

const meta = {
  title: 'Design Workflow/Approvals and Interrupts/Prompt Slice',
  parameters: {
    designWorkflow: {
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '34:2',
        sharedPluginDataKey: 'sourceMapManifest',
        uploadedAssetNodeId: '30:2',
      },
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-emphasis',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-approvals-lab/approvals-interrupts-state-matrix.png',
        'output/playwright/design-iteration-approvals-lab/approvals-interrupts-reduced-motion.png',
        'output/playwright/design-iteration-approvals-lab/approvals-interrupts-compact-loading-empty-error.png',
        'output/playwright/design-iteration-approvals-lab/approvals-interrupts-motion.webm',
      ],
      proofTargets: [
        'tool permission pending/granted/denied',
        'ask-user question pending/answered',
        'exit plan pending/approved/denied',
        'git commit pending/committed',
        'dangerous command warning',
        'outside-worktree path',
        'compact narrow panel width',
        'loading progress prompt',
        'empty prompt queue',
        'error recovery failure state',
        'video trace motion proof',
        'reduced motion',
      ],
      selectors: [
        '[data-testid="tool-permission-widget"]',
        '[data-testid="ask-user-question-widget"]',
        '[data-testid="exit-plan-mode-widget"]',
        '[data-testid="git-commit-widget"]',
      ],
      sourceFiles: approvalsSourceFiles,
      sourceMapId: 'approvals-interrupts-prompts',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ApprovalsShell({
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
        className="smarty-storybook-surface smarty-approvals-lab-surface smarty-motion-scope"
        data-component="ApprovalsInterruptsDesignWorkflow"
        data-motion={scopeMotion}
        data-testid="approvals-interrupts-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Approvals And Interrupts Prompt Slice</h1>
            <p>
              Production prompt widgets for permission requests, user
              questions, plan exits, and commit proposals, mapped to durable
              prompt state and source-to-design proof.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function ApprovalsMatrix() {
  return (
    <div className="smarty-approvals-grid">
      <WidgetFrame label="Tool permissions">
        <ToolPermissionStates />
      </WidgetFrame>
      <WidgetFrame label="User decision">
        <QuestionStates />
      </WidgetFrame>
      <WidgetFrame label="Plan interruption">
        <PlanExitStates />
      </WidgetFrame>
      <WidgetFrame label="Commit proposal">
        <CommitStates />
      </WidgetFrame>
    </div>
  );
}

export const ApprovalsInterruptsStateMatrix: Story = {
  render: () => (
    <ApprovalsShell label="state matrix">
      <ApprovalsMatrix />
    </ApprovalsShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <ApprovalsShell label="reduced" scopeMotion="reduced">
      <ApprovalsMatrix />
    </ApprovalsShell>
  ),
};

export const CompactLoadingEmptyErrorState: Story = {
  render: () => (
    <ApprovalsShell label="compact loading empty error">
      <div className="smarty-approvals-compact-stress">
        <LoadingEmptyErrorStates />
      </div>
    </ApprovalsShell>
  ),
};
