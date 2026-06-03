import { Composition } from 'remotion';
import {
  AgentElementsProgrammaticMotionReview,
  agentElementsProgrammaticMotionReviewConfig,
} from './AgentElementsProgrammaticMotionReview';
import '../index.css';
import '../../../.storybook/preview.css';

export function RemotionRoot() {
  return (
    <Composition
      component={AgentElementsProgrammaticMotionReview}
      defaultProps={{ mode: 'normal', showGuides: true }}
      durationInFrames={agentElementsProgrammaticMotionReviewConfig.durationInFrames}
      fps={agentElementsProgrammaticMotionReviewConfig.fps}
      height={agentElementsProgrammaticMotionReviewConfig.height}
      id={agentElementsProgrammaticMotionReviewConfig.id}
      width={agentElementsProgrammaticMotionReviewConfig.width}
    />
  );
}
