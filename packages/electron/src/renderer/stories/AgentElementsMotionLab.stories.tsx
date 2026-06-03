import { useEffect, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useAnimate } from 'motion/react-mini';
import {
  AgentCommandToolCard,
  AgentEditToolCard,
  AgentMarkdown,
  AgentPlanCard,
  AgentProgressCard,
  AgentQuestionCard,
  AgentTodoCard,
  AgentTranscriptRow,
} from '@nimbalyst/runtime/ui/AgentElements';

const agentElementsEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

const motionTokens = [
  ['--an-motion-duration-fast', '150ms'],
  ['--an-motion-duration-entry', '180ms'],
  ['--an-motion-duration-emphasis', '220ms'],
  ['--an-motion-duration-pulse', '1.2s'],
  ['--an-motion-stagger-row', '60ms'],
  ['--an-motion-stagger-item', '80ms'],
  ['--an-motion-ease-out', 'cubic-bezier(0.16, 1, 0.3, 1)'],
  ['--an-motion-ease-pulse', 'ease-out'],
] as const;

const meta = {
  title: 'Design Workflow/Motion Lab/Agent Elements',
  parameters: {
    designWorkflow: {
      sourceMapId: 'agent-elements-motion-lab',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: [
        'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsMessages.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsToolRenderers.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsFrameworkEvents.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsStreamEvents.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsTodoPlan.css',
        'packages/electron/.storybook/preview.css',
      ],
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '5:25',
        uploadedAssetNodeId: '1:2',
        htmlToDesignCaptureNodeId: '4:2',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      motionTokens: motionTokens.map(([name]) => name),
      proofArtifacts: [
        'output/playwright/design-iteration-motion-lab/normal-motion.png',
        'output/playwright/design-iteration-motion-lab/reduced-motion.png',
        'output/playwright/design-iteration-motion-lab/motion-lab-compact-overflow.png',
        'output/playwright/design-iteration-motion-lab/motion-lab-empty-error-recovery.png',
        'output/playwright/design-iteration-motion-lab/motion-lab.webm',
      ],
      proofTargets: [
        'normal motion',
        'slow motion',
        'reduced motion',
        'streaming transcript',
        'tool-card progress',
        'approval prompt',
        'compact responsive motion lab',
        'empty motion queue',
        'error recovery',
        'long path overflow',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function MotionLabShell({
  children,
  label,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  scopeMotion?: 'slow' | 'reduced';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-motion-lab-surface smarty-motion-scope"
        data-component="AgentElementsMotionLab"
        data-motion={scopeMotion}
        data-testid="agent-elements-motion-lab"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Agent Elements Motion Lab</h1>
            <p>
              Tokenized runtime motion, Storybook speed controls, and production
              agent states for design review.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function MotionTokenInventory() {
  return (
    <section className="smarty-motion-token-table" data-component="MotionTokenInventory">
      {motionTokens.map(([name, value]) => (
        <div className="smarty-motion-token-row" key={name}>
          <code>{name}</code>
          <span>{value}</span>
        </div>
      ))}
    </section>
  );
}

function ProgrammaticMotionProbe() {
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    if (!scope.current) return undefined;

    const isReduced = Boolean(scope.current.closest('[data-motion="reduced"]'));
    const isSlow = Boolean(scope.current.closest('[data-motion="slow"]'));

    if (isReduced) {
      scope.current.style.opacity = '1';
      return undefined;
    }

    const entryDuration = isSlow ? 0.7 : 0.18;
    const pulseDuration = isSlow ? 2.4 : 1.2;

    const entry = animate(
      scope.current,
      { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] },
      { duration: entryDuration, ease: agentElementsEase }
    );
    const pulse = animate(
      '.smarty-motion-programmatic-glyph',
      { rotate: ['0deg', '1.5deg', '0deg'], scale: [1, 1.04, 1] },
      {
        duration: pulseDuration,
        ease: agentElementsEase,
        repeat: Infinity,
      }
    );

    return () => {
      entry.stop();
      pulse.stop();
    };
  }, [animate, scope]);

  return (
    <div
      className="smarty-motion-programmatic-probe"
      data-component="ProgrammaticMotionProbe"
      ref={scope}
      style={{ opacity: 0 }}
    >
      <div className="smarty-motion-programmatic-glyph" />
      <div>
        <strong>Motion for React probe</strong>
        <span>Lifecycle motion uses the Agent Elements entry timing and easing.</span>
      </div>
    </div>
  );
}

function MotionStateMatrix() {
  return (
    <div className="smarty-motion-state-column">
      <AgentTranscriptRow metadata="Smarty Code" name="Agent" role="assistant" status="streaming">
        <AgentMarkdown
          blocks={[
            {
              content:
                'Streaming rows enter with the shared entry duration, stagger rows with the shared row delay, and collapse to static copy under reduced motion.',
              type: 'paragraph',
            },
            {
              items: ['Transcript entry', 'Tool progress', 'Approval interruption'],
              type: 'list',
            },
          ]}
          isStreaming
        />
      </AgentTranscriptRow>

      <div className="smarty-motion-state-row">
        <AgentProgressCard
          elapsedLabel="00:24"
          label="Visual proof capture"
          status="running"
          updates={[
            {
              detail: 'Token inventory and story metadata',
              id: 'tokens',
              label: 'Motion tokens extracted',
              tone: 'success',
            },
            {
              detail: 'Normal, slow, and reduced controls',
              id: 'controls',
              label: 'Storybook controls active',
              tone: 'running',
            },
          ]}
        />

        <AgentCommandToolCard
          command="npm run chromatic --workspace packages/electron"
          cwd="/smarty-code/forks/nimbalyst"
          output="Publishing Motion Lab states for branch visual review..."
          status="running"
        />
      </div>

      <div className="smarty-motion-state-row">
        <AgentEditToolCard
          addedLines={6}
          diffLines={[
            { content: '.agent-elements-live-bridge {', type: 'context' },
            {
              content:
                '  animation: agent-elements-live-bridge-in var(--an-motion-duration-entry) var(--an-motion-ease-out) both;',
              type: 'add',
            },
            { content: '}', type: 'context' },
          ]}
          filePath="packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css"
          operation="edit"
          removedLines={0}
          status="pending_approval"
        />

        <AgentQuestionCard
          description="Review the normal, slow, and reduced variants before accepting the timing contract."
          interactionMode="display"
          options={[
            {
              description: 'Use these tokens as the baseline for this branch.',
              id: 'accept',
              label: 'Accept timing',
            },
            {
              description: 'Keep this story open for another pass.',
              id: 'revise',
              label: 'Revise',
            },
          ]}
          question="Motion timing approval"
          status="pending"
        />
      </div>

      <AgentTodoCard
        isStreaming
        items={[
          {
            content: 'Extract shared Agent Elements motion tokens',
            status: 'completed',
          },
          {
            activeForm: 'Reviewing Storybook speed variants',
            content: 'Review Storybook speed variants',
            status: 'in_progress',
          },
          {
            content: 'Capture Playwright video proof',
            status: 'pending',
          },
        ]}
        subtitle="Motion workflow"
        title="Motion proof checklist"
      />
    </div>
  );
}

function MotionLabContent() {
  return (
    <div className="smarty-motion-lab-grid">
      <div className="smarty-motion-proof-column">
        <MotionTokenInventory />
        <ProgrammaticMotionProbe />
        <AgentPlanCard
          defaultExpanded
          fileName="motion-contract.md"
          status="awaiting_approval"
          steps={[
            { label: 'Tokenize runtime CSS motion', status: 'completed' },
            { label: 'Expose normal, slow, and reduced variants', status: 'completed' },
            { label: 'Record motion/video proof path', status: 'in_progress' },
          ]}
          summary="The Motion Lab keeps source motion tied to concrete CSS variables, Storybook controls, and branch review artifacts."
          title="Agent Elements motion contract"
        />
      </div>

      <MotionStateMatrix />
    </div>
  );
}

const longMotionProofPath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/output/playwright/design-iteration-motion-lab/motion-lab-compact-overflow-proof-with-a-very-long-local-first-path-and-tokenized-state-name.png';

function MotionCompactOverflowContent() {
  return (
    <div
      className="smarty-motion-stress-grid"
      data-component="MotionCompactOverflowContent"
      data-testid="agent-elements-motion-lab-compact-overflow"
    >
      <section className="smarty-motion-stress-frame smarty-motion-compact-frame">
        <div className="smarty-motion-stress-label">Compact responsive timing</div>
        <MotionTokenInventory />
        <ProgrammaticMotionProbe />
        <AgentPlanCard
          defaultExpanded
          fileName="motion-compact-contract.md"
          status="awaiting_approval"
          steps={[
            { label: 'Constrain the lab to a narrow proof rail', status: 'completed' },
            { label: 'Verify labels wrap without changing timing tokens', status: 'in_progress' },
            { label: 'Keep reduced-motion snapshot static', status: 'pending' },
          ]}
          summary="The compact proof keeps timing controls, state labels, and approval actions legible in a narrow designer cockpit rail."
          title="Compact motion proof"
        />
      </section>

      <section className="smarty-motion-stress-frame">
        <div className="smarty-motion-stress-label">Long path and overflow review</div>
        <div className="smarty-motion-overflow-sample">
          <span>Proof artifact path</span>
          <code>{longMotionProofPath}</code>
        </div>
        <AgentCommandToolCard
          command="node scripts/design-motion-review.cjs --surface agent-elements-motion-lab --capture-overflow-proof"
          cwd="/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/packages/electron/src/renderer/stories/very-long-motion-review-worktree"
          output="Capturing compact responsive motion proof while preserving tokenized timing, readable wrapping, and non-overlapping control labels."
          status="running"
        />
        <AgentEditToolCard
          addedLines={9}
          diffLines={[
            { content: '.smarty-motion-lab-surface[data-proof="compact-overflow"] {', type: 'context' },
            { content: '  width: min(100%, 620px);', type: 'add' },
            { content: '  overflow-wrap: anywhere;', type: 'add' },
            { content: '}', type: 'context' },
          ]}
          filePath="packages/electron/src/renderer/stories/AgentElementsMotionLab.stories.tsx"
          operation="edit"
          removedLines={0}
          status="pending_approval"
        />
      </section>
    </div>
  );
}

function MotionEmptyErrorContent() {
  return (
    <div
      className="smarty-motion-stress-grid"
      data-component="MotionEmptyErrorContent"
      data-testid="agent-elements-motion-lab-empty-recovery"
    >
      <section className="smarty-motion-stress-frame">
        <div className="smarty-motion-stress-label">Empty motion queue</div>
        <div className="smarty-motion-empty-panel" data-component="MotionEmptyQueueState">
          <strong>No motion capture is queued</strong>
          <span>Start with a surface, token, and proof target before recording a video artifact.</span>
        </div>
        <AgentProgressCard
          elapsedLabel="idle"
          label="Motion capture queue"
          status="idle"
          updates={[]}
        />
      </section>

      <section className="smarty-motion-stress-frame">
        <div className="smarty-motion-stress-label">Error recovery</div>
        <AgentCommandToolCard
          command="node scripts/design-motion-review.cjs --check"
          cwd="/smarty-code/design-iteration"
          output="Motion video proof failed because sampled frames were identical. Capture another interaction pass before asking Paul to approve motion."
          status="error"
        />
        <AgentQuestionCard
          description="Keep the source-map packet intact and recapture the same surface instead of accepting a stale video."
          interactionMode="display"
          options={[
            {
              description: 'Recapture the same Storybook story and update the artifact hash.',
              id: 'retry',
              label: 'Retry capture',
            },
            {
              description: 'Record a revise note for the motion timing before retrying.',
              id: 'revise',
              label: 'Revise timing',
            },
          ]}
          question="Motion proof recovery"
          status="pending"
        />
        <AgentTodoCard
          items={[
            { content: 'Keep the failed artifact out of the acceptance packet', status: 'completed' },
            { activeForm: 'Recapturing motion proof', content: 'Recapture motion proof', status: 'in_progress' },
            { content: 'Recheck reduced motion after retry', status: 'pending' },
          ]}
          subtitle="Recovery workflow"
          title="Motion recovery checklist"
        />
      </section>
    </div>
  );
}

export const NormalMotion: Story = {
  render: () => (
    <MotionLabShell label="normal">
      <MotionLabContent />
    </MotionLabShell>
  ),
};

export const SlowMotionReview: Story = {
  render: () => (
    <MotionLabShell label="slow" scopeMotion="slow">
      <MotionLabContent />
    </MotionLabShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <MotionLabShell label="reduced" scopeMotion="reduced">
      <MotionLabContent />
    </MotionLabShell>
  ),
};

export const CompactOverflowReview: Story = {
  render: () => (
    <MotionLabShell label="compact + overflow">
      <MotionCompactOverflowContent />
    </MotionLabShell>
  ),
};

export const EmptyErrorRecoveryReview: Story = {
  render: () => (
    <MotionLabShell label="empty + recovery">
      <MotionEmptyErrorContent />
    </MotionLabShell>
  ),
};
