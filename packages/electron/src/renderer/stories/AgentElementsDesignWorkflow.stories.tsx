import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AgentCommandToolCard,
  AgentEditToolCard,
  AgentErrorCard,
  AgentErrorMessage,
  AgentMarkdown,
  AgentPlanCard,
  AgentProgressCard,
  AgentQuestionCard,
  AgentSearchToolCard,
  AgentTodoCard,
  AgentTranscriptRow,
  AgentUserMessageBody,
} from '@nimbalyst/runtime/ui/AgentElements';

const meta = {
  title: 'Design Workflow/Agent Elements/Transcript Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'agent-elements-transcript-running-app',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: [
        'packages/runtime/src/ui/AgentElements',
        'packages/electron/src/renderer/index.css',
        'forks/nimbalyst/DESIGN.md',
      ],
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '5:15',
        uploadedAssetNodeId: '2:2',
        htmlToDesignCaptureNodeId: '3:2',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      selectors: [
        '[data-testid="agent-elements-transcript-row"]',
        '[data-testid="agent-elements-tool-card"]',
        '[data-testid="agent-elements-progress-card"]',
        '[data-testid="agent-elements-question-card"]',
        '[data-testid="agent-elements-todo-card"]',
        '[data-testid="agent-elements-plan-card"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-emphasis',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/design-lab/agent-elements-running-app/live-preview-manifest.json',
        'output/design-lab/agent-elements-running-app/live-preview-agent-mode-dark.png',
        'output/design-lab/agent-elements-running-app/live-preview-agent-mode-motion.webm',
        'output/design-lab/agent-elements-running-app/live-preview-agent-mode-reduced-motion.png',
        'output/playwright/design-iteration-agent-elements-states/empty-transcript-state.png',
        'output/playwright/design-iteration-agent-elements-states/error-recovery-state.png',
      ],
      proofTargets: [
        'light',
        'dark',
        'compact',
        'long text',
        'streaming',
        'approval',
        'empty',
        'no results',
        'error recovery',
        'tool error',
        'motion video',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function StoryShell({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <main className="smarty-storybook-canvas">
      <section className="smarty-storybook-surface" data-component="DesignWorkflowStorySurface">
        <header className="smarty-storybook-meta">
          <div>
            <h1>Agent Elements Transcript Slice</h1>
            <p>
              Production Agent Elements components rendered for design review,
              Chromatic snapshots, Figma mapping, and agent-readable source
              metadata.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        <div className="smarty-storybook-transcript">{children}</div>
      </section>
    </main>
  );
}

export const DailyDriverFlow: Story = {
  render: () => (
    <StoryShell label="daily driver">
      <AgentTranscriptRow
        metadata="OpenAI Codex / gpt-5"
        name="Paul"
        role="user"
        status="09:42"
      >
        <AgentUserMessageBody
          attachments={[
            {
              detail: 'Design iteration branch',
              kind: 'file',
              name: 'forks/nimbalyst',
            },
          ]}
          content="Tighten the agent transcript surface and show me the motion states before we commit the design."
        />
      </AgentTranscriptRow>

      <AgentTranscriptRow
        metadata="Smarty Code"
        name="Agent"
        role="assistant"
        status="streaming"
      >
        <AgentMarkdown
          blocks={[
            {
              type: 'paragraph',
              content:
                'I am checking the current renderer fixtures, mapping the surface to Agent Elements tokens, and preparing a focused visual proof pack.',
            },
            {
              type: 'list',
              items: [
                'Keep transcript rows left aligned',
                'Preserve compact identity rows',
                'Capture dark, light, compact, and reduced-motion variants',
              ],
            },
          ]}
          isStreaming
        />
      </AgentTranscriptRow>

      <AgentProgressCard
        elapsedLabel="00:18"
        label="Design review packet"
        status="running"
        updates={[
          {
            id: 'fixture',
            label: 'Loaded Agent Elements fixture',
            tone: 'success',
          },
          {
            id: 'motion',
            detail: 'Streaming shimmer and disclosure states',
            label: 'Recording motion states',
            tone: 'running',
          },
        ]}
      />

      <AgentCommandToolCard
        command="npm run build-storybook --workspace packages/electron"
        cwd="/smarty-code/forks/nimbalyst"
        output="Storybook build started. Rendering Agent Elements transcript slice..."
        status="running"
      />

      <AgentSearchToolCard
        query="AgentTranscriptRow AgentToolCard"
        results={[
          {
            excerpt: 'Root row with stable semantic marker and left alignment.',
            line: 45,
            path: 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.tsx',
            title: 'AgentTranscriptRow',
          },
          {
            excerpt: 'Shared card shell for command, edit, search, MCP, and generic tools.',
            line: 87,
            path: 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.tsx',
            title: 'AgentToolCard',
          },
        ]}
        source="code"
        status="completed"
        summary="2 source anchors"
      />

      <AgentEditToolCard
        addedLines={8}
        diffLines={[
          { content: '.agent-elements-transcript-row {', type: 'context' },
          { content: '  data-agent-align: left;', type: 'add' },
          { content: '  border-radius: var(--an-tool-border-radius);', type: 'add' },
          { content: '}', type: 'context' },
        ]}
        filePath="packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css"
        operation="edit"
        removedLines={0}
        status="completed"
      />

      <AgentTodoCard
        isStreaming
        items={[
          {
            content: 'Create Storybook component-state catalog',
            status: 'completed',
          },
          {
            activeForm: 'Capture Chromatic baseline',
            content: 'Capture Chromatic baseline',
            status: 'in_progress',
          },
          {
            content: 'Roundtrip two surfaces through Figma',
            status: 'pending',
          },
        ]}
        subtitle="Design workflow setup"
        title="Workflow checklist"
      />
    </StoryShell>
  ),
};

export const ApprovalAndPlan: Story = {
  render: () => (
    <StoryShell label="approval">
      <AgentPlanCard
        defaultExpanded
        fileName="design-iteration-plan.md"
        status="awaiting_approval"
        steps={[
          { label: 'Build Design Lab fixture surface', status: 'completed' },
          { label: 'Add Motion Lab controls', status: 'in_progress' },
          { label: 'Publish Chromatic baseline', status: 'pending' },
        ]}
        summary="This slice establishes the component-state proof path before broader app surfaces are captured."
        title="Approve first design workflow baseline"
      />

      <AgentQuestionCard
        description="This keeps Chromatic as proof infrastructure while source changes still happen in React, CSS variables, and Agent Elements primitives."
        interactionMode="display"
        options={[
          {
            description: 'Use this as the visual baseline for future diffs.',
            id: 'accept',
            label: 'Accept baseline',
          },
          {
            description: 'Keep iterating locally before publishing more variants.',
            id: 'iterate',
            label: 'Iterate once more',
          },
        ]}
        question="Should this state become the first hosted design baseline?"
        status="pending"
      />
    </StoryShell>
  ),
};

export const OverflowAndLongText: Story = {
  render: () => (
    <StoryShell label="overflow">
      <AgentTranscriptRow
        metadata="Compact panel / long path"
        name="Agent"
        role="assistant"
        status="completed"
      >
        <AgentMarkdown
          blocks={[
            {
              type: 'paragraph',
              content:
                'This story intentionally includes long labels and paths so Chromatic can catch clipping, wrapping, or layout drift in compact design review panels.',
            },
            {
              type: 'code',
              language: 'path',
              content:
                '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.tsx',
            },
          ]}
        />
      </AgentTranscriptRow>

      <AgentCommandToolCard
        command="rg --fixed-strings 'agent-elements-card-inline-padding' packages/runtime/src/ui/AgentElements"
        cwd="/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst"
        exitCode={0}
        output="packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css: --agent-elements-card-inline-padding"
        status="completed"
      />
    </StoryShell>
  ),
};

export const EmptyTranscriptState: Story = {
  render: () => (
    <StoryShell label="empty">
      <AgentTranscriptRow
        metadata="New agent session"
        name="Agent"
        role="assistant"
        status="idle"
      >
        <AgentMarkdown
          blocks={[
            {
              type: 'paragraph',
              content:
                'No transcript events are available yet. The surface keeps the first-turn state quiet while preserving the same row rhythm and text selection model as populated sessions.',
            },
          ]}
        />
      </AgentTranscriptRow>

      <AgentSearchToolCard
        query="source-map warnings"
        results={[]}
        source="code"
        status="completed"
        summary="No matching files found in this design slice."
      />
    </StoryShell>
  ),
};

export const ErrorRecoveryState: Story = {
  render: () => (
    <StoryShell label="error recovery">
      <AgentTranscriptRow
        metadata="Smarty Code"
        name="Agent"
        role="assistant"
        status="interrupted"
      >
        <AgentErrorMessage
          detail="The retry action should stay visible, selectable text should remain selectable, and reduced-motion mode must not hide the recovery path."
          kind="tool_error"
          message="The design proof capture failed before writing the expected artifact."
          title="Motion proof interrupted"
        />
      </AgentTranscriptRow>

      <AgentCommandToolCard
        command="npm run design-lab:capture --workspace packages/electron"
        cwd="/smarty-code/forks/nimbalyst"
        exitCode={1}
        output="Motion video capture produced identical frames; no animated proof was captured."
        status="error"
      />

      <AgentErrorCard
        actions={[
          {
            label: 'Open proof packet',
          },
          {
            label: 'Retry capture',
          },
        ]}
        detail="Recovery should point back to the same source-map-backed proof packet instead of creating an untracked screenshot."
        kind="service"
        message="Capture proof is missing, so the surface remains pending until a fresh local artifact exists."
        title="Proof artifact unavailable"
      />
    </StoryShell>
  ),
};
