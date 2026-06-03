import Rive, { Alignment, Fit, Layout } from '@rive-app/react-canvas';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';

const riveSourceFiles = [
  'packages/electron/src/renderer/stories/RiveAuthoredAnimationDesignWorkflow.stories.tsx',
  'packages/electron/.storybook/preview.css',
  'packages/electron/package.json',
  'docs/design-iteration-rive-asset-contract.md',
  'docs/design-iteration-rive-assets.json',
  'scripts/design-rive-asset-journal.cjs',
  'scripts/design-rive-asset-review.cjs',
];

const stateMachineInputs = [
  {
    input: 'status',
    kind: 'number',
    values: '0 idle, 1 thinking, 2 acting, 3 attention, 4 complete, 5 error',
  },
  {
    input: 'isFocused',
    kind: 'boolean',
    values: 'focus state from the owning React control',
  },
  {
    input: 'isReducedMotion',
    kind: 'boolean',
    values: 'static or near-static fallback state',
  },
  {
    input: 'speed',
    kind: 'number',
    values: '0 paused, 1 normal, 2 slow review',
  },
  {
    input: 'restart',
    kind: 'trigger',
    values: 'replay the current state for review',
  },
] as const;

const reviewStates = [
  {
    label: 'Idle',
    tone: 'neutral',
    detail: 'Default standing state for non-streaming agent surfaces.',
    status: '0',
  },
  {
    label: 'Thinking',
    tone: 'running',
    detail: 'Subtle loop while model output or tool planning is active.',
    status: '1',
  },
  {
    label: 'Needs attention',
    tone: 'attention',
    detail: 'Prompt, permission, or blocked state requiring user response.',
    status: '3',
  },
  {
    label: 'Complete',
    tone: 'success',
    detail: 'Settled state after the action resolves.',
    status: '4',
  },
] as const;

const meta = {
  title: 'Design Workflow/Motion Lab/Rive Authored Animation',
  parameters: {
    designWorkflow: {
      sourceMapId: 'rive-authored-animation-review',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: riveSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '47:2',
        uploadedAssetNodeId: '44:2',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      riveRuntime: {
        packageName: '@rive-app/react-canvas',
        component: 'Rive',
        layout: 'new Layout({ fit: Fit.Contain, alignment: Alignment.Center })',
        requiredInputs: stateMachineInputs.map(({ input }) => input),
      },
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-rive-lab/rive-asset-intake-matrix.png',
        'output/playwright/design-iteration-rive-lab/rive-reduced-motion.png',
        'output/playwright/design-iteration-rive-lab/rive-compact-empty-overflow.png',
        'output/playwright/design-iteration-rive-lab/rive-motion-trace.png',
        'output/playwright/design-iteration-rive-lab/rive-motion-trace.webm',
      ],
      proofTargets: [
        'asset intake checklist',
        'state-machine inputs',
        'runtime ready boundary',
        'loading/error fallback',
        'compact narrow mobile viewport review',
        'empty asset manifest state',
        'long overflow wrap path stress',
        'motion video trace',
        'reduced motion fallback',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function RiveLabShell({
  children,
  layout,
  label,
  scopeMotion,
}: {
  children: ReactNode;
  layout?: 'compact';
  label: string;
  scopeMotion?: 'slow' | 'reduced';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-rive-lab-surface smarty-motion-scope"
        data-component="RiveAuthoredAnimationLab"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="rive-authored-animation-lab"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Rive Authored Animation Review</h1>
            <p>
              Designer-owned state-machine assets, runtime boundaries, and
              static fallbacks before a `.riv` file is wired into production.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function RiveRuntimePreview({
  artboard = 'AgentStatus',
  reduced = false,
  src,
  stateMachine = 'AgentStatusMachine',
}: {
  artboard?: string;
  reduced?: boolean;
  src?: string;
  stateMachine?: string;
}) {
  if (!src || reduced) {
    return (
      <div className="smarty-rive-placeholder" data-state={reduced ? 'reduced' : 'missing'}>
        <div className="smarty-rive-placeholder-mark" aria-hidden="true" />
        <strong>{reduced ? 'Static fallback' : 'Awaiting .riv asset'}</strong>
        <span>
          {reduced
            ? 'Reduced-motion review uses a non-animated state that still communicates status.'
            : 'Drop a committed .riv asset into the manifest before claiming authored-animation proof.'}
        </span>
      </div>
    );
  }

  return (
    <Rive
      aria-label="Rive authored animation preview"
      artboard={artboard}
      automaticallyHandleEvents={false}
      layout={new Layout({ alignment: Alignment.Center, fit: Fit.Contain })}
      shouldResizeCanvasToContainer
      src={src}
      stateMachines={stateMachine}
      style={{ height: '100%', width: '100%' }}
      useOffscreenRenderer
    />
  );
}

function RiveReviewFrame({
  children,
  label,
  span,
}: {
  children: ReactNode;
  label: string;
  span?: boolean;
}) {
  return (
    <article className="smarty-rive-review-frame" data-component="RiveReviewFrame" data-span={span}>
      <span className="smarty-rive-review-label">{label}</span>
      {children}
    </article>
  );
}

function RiveIntakeChecklist() {
  return (
    <RiveReviewFrame label="asset intake">
      <div className="smarty-rive-checklist" data-testid="rive-asset-intake-checklist">
        <div>
          <span>asset id</span>
          <strong>agent-status-pulse</strong>
        </div>
        <div>
          <span>source</span>
          <strong>pending committed .riv file</strong>
        </div>
        <div>
          <span>runtime</span>
          <strong>@rive-app/react-canvas</strong>
        </div>
        <div>
          <span>proof</span>
          <strong>Storybook + screenshot + reduced motion</strong>
        </div>
      </div>
    </RiveReviewFrame>
  );
}

function RiveStateMachineTable() {
  return (
    <RiveReviewFrame label="state machine">
      <div className="smarty-rive-machine-table" data-testid="rive-state-machine-inputs">
        {stateMachineInputs.map((item) => (
          <div className="smarty-rive-machine-row" key={item.input}>
            <code>{item.input}</code>
            <span>{item.kind}</span>
            <p>{item.values}</p>
          </div>
        ))}
      </div>
    </RiveReviewFrame>
  );
}

function RiveRuntimeFrame({ reduced = false }: { reduced?: boolean }) {
  return (
    <RiveReviewFrame label={reduced ? 'reduced motion' : 'runtime boundary'}>
      <div className="smarty-rive-preview-stage" data-testid="rive-runtime-preview">
        <RiveRuntimePreview reduced={reduced} />
      </div>
      <div className="smarty-rive-runtime-meta">
        <span>artboard</span>
        <strong>AgentStatus</strong>
        <span>state machine</span>
        <strong>AgentStatusMachine</strong>
      </div>
    </RiveReviewFrame>
  );
}

function RiveStatusMatrix() {
  return (
    <RiveReviewFrame label="review states">
      <div className="smarty-rive-status-grid" data-testid="rive-review-state-matrix">
        {reviewStates.map((state) => (
          <div className="smarty-rive-status-cell" data-tone={state.tone} key={state.label}>
            <span>Status {state.status}</span>
            <strong>{state.label}</strong>
            <p>{state.detail}</p>
          </div>
        ))}
      </div>
    </RiveReviewFrame>
  );
}

function RiveErrorFrame() {
  return (
    <RiveReviewFrame label="loading and error">
      <div className="smarty-rive-error-state" data-testid="rive-loading-error-fallback">
        <strong>Asset unavailable</strong>
        <p>
          Product code must fall back to a static status mark and visible state
          text if a Rive asset fails to load.
        </p>
      </div>
    </RiveReviewFrame>
  );
}

function RiveEmptyAssetFrame() {
  return (
    <RiveReviewFrame label="empty asset manifest">
      <div className="smarty-rive-empty-state" data-testid="rive-empty-asset-state">
        <strong>No authored asset selected</strong>
        <p>
          The review workflow still shows expected artboard, state machine, and
          fallback requirements before Paul approves a committed `.riv` file.
        </p>
      </div>
    </RiveReviewFrame>
  );
}

function RiveOverflowFrame() {
  return (
    <RiveReviewFrame label="long path and input overflow" span>
      <div className="smarty-rive-overflow-stack" data-testid="rive-long-overflow-state">
        <code>
          packages/electron/src/renderer/assets/rive/agent-status-pulse/designer-reviewed-but-not-yet-product-approved/agent-status-machine-with-long-state-input-names.riv
        </code>
        <p>
          State input `status.attention.permission.blocked.waiting_for_paul_decision`
          must wrap without clipping in compact review packets.
        </p>
      </div>
    </RiveReviewFrame>
  );
}

function RiveMotionTraceFrame() {
  return (
    <RiveReviewFrame label="motion trace fallback" span>
      <div className="smarty-rive-motion-trace-stage" data-testid="rive-motion-trace-stage">
        <div className="smarty-rive-motion-glyph" aria-hidden="true">
          <span />
        </div>
        <div className="smarty-rive-motion-copy">
          <strong>Programmatic review pulse</strong>
          <p>
            Temporary source-backed motion proves the video trace path until a
            Paul-approved `.riv` state machine is committed.
          </p>
        </div>
      </div>
    </RiveReviewFrame>
  );
}

function RiveCompactStressMatrix() {
  return (
    <div className="smarty-rive-grid">
      <RiveRuntimeFrame reduced />
      <RiveEmptyAssetFrame />
      <RiveOverflowFrame />
      <RiveStateMachineTable />
      <RiveErrorFrame />
    </div>
  );
}

function RiveMotionTraceMatrix() {
  return (
    <div className="smarty-rive-grid">
      <RiveMotionTraceFrame />
      <RiveStatusMatrix />
      <RiveRuntimeFrame />
      <RiveErrorFrame />
    </div>
  );
}

function RiveReviewMatrix({ reduced = false }: { reduced?: boolean }) {
  return (
    <div className="smarty-rive-grid">
      <RiveRuntimeFrame reduced={reduced} />
      <RiveIntakeChecklist />
      <RiveStateMachineTable />
      <RiveStatusMatrix />
      <RiveErrorFrame />
    </div>
  );
}

export const AssetIntakeMatrix: Story = {
  render: () => (
    <RiveLabShell label="intake">
      <RiveReviewMatrix />
    </RiveLabShell>
  ),
};

export const ReducedMotionFallback: Story = {
  render: () => (
    <RiveLabShell label="reduced" scopeMotion="reduced">
      <RiveReviewMatrix reduced />
    </RiveLabShell>
  ),
};

export const StateMachineSpec: Story = {
  render: () => (
    <RiveLabShell label="spec">
      <div className="smarty-rive-spec-layout">
        <RiveStateMachineTable />
        <RiveStatusMatrix />
      </div>
    </RiveLabShell>
  ),
};

export const CompactEmptyOverflowReview: Story = {
  render: () => (
    <RiveLabShell label="compact empty overflow" layout="compact" scopeMotion="reduced">
      <RiveCompactStressMatrix />
    </RiveLabShell>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <RiveLabShell label="motion trace" scopeMotion="slow">
      <RiveMotionTraceMatrix />
    </RiveLabShell>
  ),
};
