import type { Meta, StoryObj } from '@storybook/react-vite';
import { Player, type PlayerRef } from '@remotion/player';
import { useEffect, useRef } from 'react';
import {
  AgentElementsProgrammaticMotionReview,
  agentElementsProgrammaticMotionReviewConfig,
  remotionReviewMotionTokens,
  type ProgrammaticMotionMode,
  type ProgrammaticMotionScenario,
} from '../remotion/AgentElementsProgrammaticMotionReview';

declare global {
  interface Window {
    __SMARTY_REMOTION_PLAYER__?: PlayerRef | null;
  }
}

const meta = {
  title: 'Design Workflow/Motion Lab/Remotion Programmatic Review',
  parameters: {
    designWorkflow: {
      sourceMapId: 'agent-elements-remotion-review',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: [
        'packages/electron/src/renderer/remotion/AgentElementsProgrammaticMotionReview.tsx',
        'packages/electron/src/renderer/remotion/Root.tsx',
        'packages/electron/src/renderer/stories/AgentElementsRemotionReview.stories.tsx',
        'packages/electron/.storybook/preview.css',
        'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css',
      ],
      motionRuntime: 'motion',
      reviewSurface: 'remotion',
      motionTokens: remotionReviewMotionTokens.map(([name]) => name),
      proofArtifacts: [
        'output/remotion/agent-elements-programmatic-motion-review.png',
        'output/remotion/agent-elements-programmatic-motion-review.webm',
      ],
      proofTargets: [
        'frame scrub',
        'normal timing',
        'slow timing',
        'reduced motion',
        'streaming transcript',
        'tool progress',
        'approval interruption',
        'composer return',
        'long overflow source path stress',
        'empty state motion review queue',
        'error recovery failed render state',
        'compact responsive narrow review frame',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ReviewPlayer({
  mode = 'normal',
  scenario = 'default',
}: {
  mode?: ProgrammaticMotionMode;
  scenario?: ProgrammaticMotionScenario;
}) {
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    window.__SMARTY_REMOTION_PLAYER__ = playerRef.current;
    return () => {
      if (window.__SMARTY_REMOTION_PLAYER__ === playerRef.current) {
        window.__SMARTY_REMOTION_PLAYER__ = null;
      }
    };
  }, []);

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-remotion-player-shell smarty-motion-scope"
        data-component="AgentElementsRemotionReview"
        data-motion={mode}
        data-scenario={scenario}
        data-testid="agent-elements-remotion-review-story"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Remotion Programmatic Motion Review</h1>
            <p>
              Scrubbable Remotion Player for the Motion for React recipes that
              ship in Smarty Code.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{mode} / {scenario}</span>
        </header>
        <Player
          ref={playerRef}
          className="smarty-remotion-player"
          component={AgentElementsProgrammaticMotionReview}
          compositionHeight={agentElementsProgrammaticMotionReviewConfig.height}
          compositionWidth={agentElementsProgrammaticMotionReviewConfig.width}
          controls
          durationInFrames={agentElementsProgrammaticMotionReviewConfig.durationInFrames}
          fps={agentElementsProgrammaticMotionReviewConfig.fps}
          initialFrame={45}
          inputProps={{ mode, scenario, showGuides: true }}
          loop
          showVolumeControls={false}
          style={{
            aspectRatio: `${agentElementsProgrammaticMotionReviewConfig.width} / ${agentElementsProgrammaticMotionReviewConfig.height}`,
            border: '1px solid var(--an-border-color)',
            borderRadius: 10,
            overflow: 'hidden',
            width: '100%',
          }}
        />
        <section className="smarty-remotion-story-trace">
          <div>
            <strong>Runtime system</strong>
            <span>Motion for React + `--an-motion-*` tokens</span>
          </div>
          <div>
            <strong>Review system</strong>
            <span>Remotion Player and Studio frame controls</span>
          </div>
          <div>
            <strong>Proof commands</strong>
            <code>npm run remotion:still:motion-review --workspace packages/electron</code>
            <code>npm run remotion:render:motion-review --workspace packages/electron</code>
          </div>
        </section>
      </section>
    </main>
  );
}

export const ProgrammaticReviewPlayer: Story = {
  render: () => <ReviewPlayer />,
};

export const SlowTimingReview: Story = {
  render: () => <ReviewPlayer mode="slow" />,
};

export const ReducedMotionReview: Story = {
  render: () => <ReviewPlayer mode="reduced" />,
};

export const LongOverflowReview: Story = {
  render: () => <ReviewPlayer scenario="longOverflow" />,
};

export const EmptyStateReview: Story = {
  render: () => <ReviewPlayer scenario="emptyState" />,
};

export const ErrorRecoveryReview: Story = {
  render: () => <ReviewPlayer scenario="errorRecovery" />,
};

export const CompactResponsiveReview: Story = {
  render: () => <ReviewPlayer scenario="compactResponsive" />,
};
