import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import './remotion-review.css';
import {
  AgentCommandToolCard,
  AgentEditToolCard,
  AgentMarkdown,
  AgentProgressCard,
  AgentQuestionCard,
  AgentTodoCard,
  AgentTranscriptRow,
} from '../../../../runtime/src/ui/AgentElements';

export type ProgrammaticMotionMode = 'normal' | 'slow' | 'reduced';
export type ProgrammaticMotionScenario =
  | 'default'
  | 'longOverflow'
  | 'emptyState'
  | 'errorRecovery'
  | 'compactResponsive';

export interface AgentElementsProgrammaticMotionReviewProps {
  mode?: ProgrammaticMotionMode;
  scenario?: ProgrammaticMotionScenario;
  showGuides?: boolean;
}

export const agentElementsProgrammaticMotionReviewConfig = {
  durationInFrames: 150,
  fps: 30,
  height: 960,
  id: 'AgentElementsProgrammaticMotionReview',
  width: 1440,
} as const;

export const remotionReviewMotionTokens = [
  ['--an-motion-duration-fast', '150ms'],
  ['--an-motion-duration-entry', '180ms'],
  ['--an-motion-duration-emphasis', '220ms'],
  ['--an-motion-duration-pulse', '1.2s'],
  ['--an-motion-stagger-row', '60ms'],
  ['--an-motion-stagger-item', '80ms'],
  ['--an-motion-ease-out', 'cubic-bezier(0.16, 1, 0.3, 1)'],
] as const;

const phaseLabels = [
  { frame: 0, label: 'Transcript enters' },
  { frame: 18, label: 'Tool progress joins' },
  { frame: 42, label: 'Diff approval interrupts' },
  { frame: 72, label: 'Composer returns focus' },
] as const;

const scenarioLabels: Record<ProgrammaticMotionScenario, string> = {
  compactResponsive: 'Compact responsive',
  default: 'Default',
  emptyState: 'Empty state',
  errorRecovery: 'Error recovery',
  longOverflow: 'Long overflow',
};

const longPath =
  '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsProgrammaticMotionReview.overflow-regression-proof.tsx';

function modeMultiplier(mode: ProgrammaticMotionMode) {
  if (mode === 'slow') return 2.8;
  if (mode === 'reduced') return 0;
  return 1;
}

function useReveal(
  startFrame: number,
  mode: ProgrammaticMotionMode,
  options: { visibleBaseline?: boolean } = {},
) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const visibleBaseline = options.visibleBaseline ?? true;
  if (mode === 'reduced') {
    return {
      opacity: 1,
      transform: 'translateY(0px) scale(1)',
    };
  }
  const multiplier = modeMultiplier(mode);
  const duration = Math.round((fps * 0.18) * multiplier);
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(progress, [0, 1], [visibleBaseline ? 0.66 : 0, 1]);
  const scale = interpolate(progress, [0, 1], [0.985, 1]);
  const y = interpolate(progress, [0, 1], [10, 0]);
  return {
    opacity,
    transform: `translateY(${y}px) scale(${scale})`,
  };
}

function usePulse(mode: ProgrammaticMotionMode) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (mode === 'reduced') {
    return {
      opacity: 1,
      transform: 'scale(1)',
    };
  }
  const stiffness = mode === 'slow' ? 52 : 120;
  const damping = mode === 'slow' ? 18 : 20;
  const pulse = spring({
    config: { damping, mass: 0.8, stiffness },
    durationInFrames: mode === 'slow' ? 72 : 36,
    fps,
    frame: frame % (mode === 'slow' ? 72 : 36),
  });
  const scale = interpolate(pulse, [0, 1], [1, 1.035]);
  const opacity = interpolate(pulse, [0, 1], [0.72, 1]);
  return {
    opacity,
    transform: `scale(${scale})`,
  };
}

function MotionTokenList() {
  return (
    <section className="smarty-remotion-token-list" data-component="RemotionMotionTokenList">
      <div className="smarty-remotion-section-label">Motion tokens</div>
      {remotionReviewMotionTokens.map(([name, value]) => (
        <div className="smarty-remotion-token-row" key={name}>
          <code>{name}</code>
          <span>{value}</span>
        </div>
      ))}
    </section>
  );
}

function TimelineRail({ mode }: { mode: ProgrammaticMotionMode }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = Math.min(1, frame / durationInFrames);
  return (
    <aside className="smarty-remotion-timeline" data-component="RemotionProgrammaticTimeline">
      <div className="smarty-remotion-section-label">Frame review</div>
      <div className="smarty-remotion-frame-meter">
        <span style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="smarty-remotion-frame-meta">
        <strong>Frame {frame}</strong>
        <span>{mode}</span>
      </div>
      <ol>
        {phaseLabels.map((phase) => (
          <li className={frame >= phase.frame ? 'active' : ''} key={phase.frame}>
            <span>{phase.frame}</span>
            <strong>{phase.label}</strong>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function ReviewComposer({
  mode,
  scenario,
}: {
  mode: ProgrammaticMotionMode;
  scenario: ProgrammaticMotionScenario;
}) {
  const reveal = useReveal(0, mode);
  const pulse = usePulse(mode);
  const isEmpty = scenario === 'emptyState';
  return (
    <div className="smarty-remotion-composer" style={reveal} data-component="RemotionComposerReturn">
      <div>
        <strong>{isEmpty ? 'Designer steer queue' : 'Designer steer'}</strong>
        <span>
          {isEmpty
            ? 'No pending motion revisions. Keep this empty state readable before a new timing request arrives.'
            : 'Make the approval interruption feel quicker without making tool progress twitchy.'}
        </span>
      </div>
      <div className="smarty-remotion-composer-actions">
        <button type="button">{isEmpty ? 'Add note' : 'Revise timing'}</button>
        <button type="button" style={pulse}>{isEmpty ? 'Keep baseline' : 'Accept recipe'}</button>
      </div>
    </div>
  );
}

function MotionScene({
  mode,
  scenario,
}: {
  mode: ProgrammaticMotionMode;
  scenario: ProgrammaticMotionScenario;
}) {
  const transcriptReveal = useReveal(0, mode);
  const toolReveal = useReveal(18, mode);
  const approvalReveal = useReveal(42, mode);
  const isEmpty = scenario === 'emptyState';
  const isError = scenario === 'errorRecovery';
  const isLong = scenario === 'longOverflow';
  const isCompact = scenario === 'compactResponsive';
  const progressUpdates = isEmpty ? [] : [
    {
      detail: isLong
        ? `Production token source: ${longPath}`
        : 'Production token source',
      id: 'motion-core',
      label: isLong
        ? 'Motion for React timing loaded from a deliberately long source path that must wrap without clipping'
        : 'Motion for React timing loaded',
      tone: isError ? 'error' : 'success',
    },
    {
      detail: isError
        ? 'Recovery state with failed render and retained source map'
        : 'Frame scrub and replay in Remotion',
      id: 'remotion-review',
      label: isError ? 'Render recovery queued' : 'Review surface ready',
      tone: isError ? 'error' : mode === 'reduced' ? 'neutral' : 'running',
    },
  ] as const;
  const command = isLong
    ? `npm run remotion:studio --workspace packages/electron -- --composition ${agentElementsProgrammaticMotionReviewConfig.id} --note "${longPath}"`
    : 'npm run remotion:studio --workspace packages/electron';
  const commandOutput = isError
    ? 'Render failed at frame 42. Recovery keeps the last valid still, source map, and motion tokens visible for agent handoff.'
    : isEmpty
      ? 'No active motion recipe selected. Studio is waiting for a source-backed animation review request.'
      : 'Opening a frame-accurate animation review surface for tokenized Agent Elements motion...';

  return (
    <div className="smarty-remotion-scene" data-component="RemotionProgrammaticMotionScene">
      <div className="smarty-remotion-transcript-stack" style={transcriptReveal}>
        <AgentTranscriptRow metadata="Smarty Code" name="Agent" role="assistant" status="streaming">
          <AgentMarkdown
            blocks={[
              {
                content: isLong
                  ? `Streaming transcript rows use Motion for React in production and this Remotion review must keep long paths readable: ${longPath}`
                  : isEmpty
                    ? 'No animation recipe is selected. The empty motion review state should still explain what proof is missing.'
                    : isError
                      ? 'The render proof failed, so the recovery state keeps the failed frame, source path, and next verification command visible.'
                      : 'Streaming transcript rows use Motion for React in production and this Remotion surface for frame-accurate review.',
                type: 'paragraph',
              },
            ]}
            isStreaming={mode !== 'reduced' && !isEmpty && !isError}
          />
        </AgentTranscriptRow>
      </div>

      <Sequence from={18} layout="none">
        <div className="smarty-remotion-tool-grid" style={toolReveal}>
          <AgentProgressCard
            elapsedLabel="00:18"
            label={isEmpty ? 'No motion recipe selected' : 'Programmatic motion proof'}
            status={isError ? 'error' : mode === 'reduced' || isEmpty ? 'idle' : 'running'}
            updates={[...progressUpdates]}
          />
          <AgentCommandToolCard
            command={command}
            cwd={isLong ? longPath : '/smarty-code/forks/nimbalyst'}
            deniedReason={isError ? 'Recovery proof requires a fresh still render before Paul sees this timing lane.' : undefined}
            exitCode={isError ? 1 : undefined}
            output={commandOutput}
            status={isError ? 'error' : mode === 'reduced' || isEmpty ? 'completed' : 'running'}
          />
        </div>
      </Sequence>

      <Sequence from={42} layout="none">
        <div className="smarty-remotion-approval-grid" style={approvalReveal}>
          <AgentEditToolCard
            addedLines={isError ? 0 : 5}
            diffLines={[
              {
                content: isLong
                  ? `const source = "${longPath}";`
                  : 'const entry = motionRecipe.token("--an-motion-duration-entry");',
                type: 'context',
              },
              {
                content: isError
                  ? 'renderMotionProof({ frame: 42, recover: true });'
                  : 'const proof = remotion.frameScrub(entry, reducedMotion);',
                type: isError ? 'remove' : 'add',
              },
              {
                content: isCompact
                  ? 'return sourceBackedMotionChange(proof, { viewport: "narrow" });'
                  : 'return sourceBackedMotionChange(proof);',
                type: 'context',
              },
            ]}
            filePath={isLong ? longPath : 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css'}
            operation="edit"
            removedLines={isError ? 1 : 0}
            status={isError ? 'error' : isEmpty ? 'no_op' : 'pending_approval'}
          />
          <AgentQuestionCard
            description={isError
              ? 'Recovery keeps the failed frame visible while the source-backed proof is regenerated.'
              : isEmpty
                ? 'There is no active recipe. Confirm the empty review lane remains legible before adding a new motion request.'
                : 'Scrub this Remotion review surface before accepting any programmatic animation recipe.'}
            interactionMode="display"
            options={[
              {
                description: isError
                  ? 'Regenerate still and video proof before review.'
                  : 'Record the timing recipe as the current baseline.',
                id: 'accept',
                label: isError ? 'Regenerate proof' : 'Accept timing',
              },
              {
                description: isEmpty
                  ? 'Start a source-backed timing request.'
                  : 'Ask an agent for a source-backed timing tweak.',
                id: 'revise',
                label: isEmpty ? 'Start review' : 'Revise',
              },
            ]}
            question={isError ? 'Motion proof recovery' : 'Programmatic animation review'}
            status={isError ? 'expired' : 'pending'}
          />
        </div>
      </Sequence>

      <Sequence from={72} layout="none">
        <ReviewComposer mode={mode} scenario={scenario} />
      </Sequence>
    </div>
  );
}

export function AgentElementsProgrammaticMotionReview({
  mode = 'normal',
  scenario = 'default',
  showGuides = true,
}: AgentElementsProgrammaticMotionReviewProps) {
  const scenarioLabel = scenarioLabels[scenario];
  return (
    <AbsoluteFill
      className="smarty-storybook-root dark smarty-remotion-review-root"
      data-motion={mode}
      data-scenario={scenario}
      data-theme="dark"
    >
      <div
        className="smarty-remotion-review-frame"
        data-component="AgentElementsProgrammaticMotionReview"
        data-scenario={scenario}
        data-testid="agent-elements-remotion-review"
      >
        <header className="smarty-remotion-header">
          <div>
            <div className="smarty-remotion-section-label">Remotion review surface</div>
            <h1>Agent Elements programmatic motion</h1>
            <p>
              Frame-accurate review for the Motion for React recipes that ship in the app.
            </p>
          </div>
          <span>{mode} / {scenarioLabel}</span>
        </header>
        <div className="smarty-remotion-layout">
          <MotionTokenList />
          <MotionScene mode={mode} scenario={scenario} />
          {showGuides ? <TimelineRail mode={mode} /> : null}
        </div>
        <AgentTodoCard
          emptyLabel="No active motion review tasks."
          items={scenario === 'emptyState' ? [] : [
            { content: 'Keep production animation in Motion for React', status: 'completed' },
            {
              activeForm: scenario === 'compactResponsive'
                ? 'Checking compact responsive frame'
                : `Scrubbing ${scenarioLabel.toLowerCase()} frames`,
              content: 'Scrub timing in Remotion',
              status: scenario === 'errorRecovery' ? 'pending' : 'in_progress',
            },
            {
              content: scenario === 'errorRecovery'
                ? 'Regenerate still/video proof before asking Paul to accept motion'
                : 'Capture video/still proof before asking Paul to accept motion',
              status: scenario === 'errorRecovery' ? 'pending' : 'pending',
            },
          ]}
          subtitle="Animation workflow"
          status={scenario === 'errorRecovery' ? 'error' : undefined}
          title={scenario === 'emptyState' ? 'Programmatic motion review queue' : 'Programmatic motion review loop'}
        />
      </div>
    </AbsoluteFill>
  );
}
