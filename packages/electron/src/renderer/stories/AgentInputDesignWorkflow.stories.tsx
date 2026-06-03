import { useEffect, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AIInput } from '@nimbalyst/runtime/ui/AIInput';
import type { ChatAttachment } from '@nimbalyst/runtime/ai/server/types';

const composerSourceFiles = [
  'packages/runtime/src/ui/AIInput/AIInput.tsx',
  'packages/runtime/src/ui/AIInput/AIInput.css',
  'packages/electron/.storybook/preview.css',
  'forks/nimbalyst/DESIGN.md',
];

const sampleAttachments: ChatAttachment[] = [
  {
    addedAt: 1779868800000,
    filename: 'design-iteration-workflow-goal.md',
    filepath: '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/docs/design-iteration-workflow-goal.md',
    id: 'goal',
    mimeType: 'text/markdown',
    size: 8292,
    type: 'document',
  },
  {
    addedAt: 1779868801000,
    filename: 'figma-roundtrip-packet.png',
    filepath: '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/output/figma-roundtrip/figma-roundtrip-packet.png',
    id: 'figma-packet',
    mimeType: 'image/png',
    size: 241397,
    type: 'image',
  },
];

const meta = {
  title: 'Design Workflow/Agent Input/Composer Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'agent-input-composer',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: composerSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '13:2',
        uploadedAssetNodeId: '10:2',
      },
      codeConnect: {
        status: 'waived-deferred',
        realStatus: 'blocked',
        milestoneDecision: 'waived',
        actionNeeded: false,
        equivalent: 'docs/design-iteration-source-map.json',
      },
      selectors: [
        '[data-testid="ai-input"]',
        '[data-testid="ai-input-field"]',
        '[data-testid="ai-input-send-button"]',
        '[data-testid="ai-input-cancel-button"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-composer-lab/composer-state-matrix.png',
        'output/playwright/design-iteration-composer-lab/composer-reduced-motion.png',
        'output/playwright/design-iteration-composer-lab/composer-long-error-recovery.png',
        'output/playwright/design-iteration-composer-lab/composer-simple-mobile-mode.png',
        'output/playwright/design-iteration-composer-lab/composer-motion.webm',
      ],
      proofTargets: [
        'empty',
        'draft',
        'focused',
        'attachments',
        'loading/cancel',
        'disabled',
        'simple mobile mode',
        'long prompt overflow',
        'long attachment path',
        'error recovery',
        'retry after failed send',
        'motion video',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ComposerShell({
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
        className="smarty-storybook-surface smarty-composer-lab-surface smarty-motion-scope"
        data-component="AgentInputComposerLab"
        data-motion={scopeMotion}
        data-testid="agent-input-composer-lab"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Agent Input Composer Slice</h1>
            <p>
              Production composer states for design review, focus/submit motion,
              attachment handling, and source-to-Figma mapping.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function ComposerFrame({
  attachments = [],
  disabled = false,
  focusOnMount = false,
  initialValue,
  isLoading = false,
  label,
  placeholder,
  statusLabel = 'last action',
  statusTone = 'neutral',
  simpleMode = false,
}: {
  attachments?: ChatAttachment[];
  disabled?: boolean;
  focusOnMount?: boolean;
  initialValue: string;
  isLoading?: boolean;
  label: string;
  placeholder?: string;
  statusLabel?: string;
  statusTone?: 'neutral' | 'error' | 'recovery';
  simpleMode?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [activeAttachments, setActiveAttachments] = useState(attachments);

  useEffect(() => {
    if (!focusOnMount) return undefined;
    const rafId = requestAnimationFrame(() => {
      document.querySelector<HTMLTextAreaElement>('[data-testid="ai-input-field"]')?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, [focusOnMount]);

  return (
    <article className="smarty-composer-review-frame" data-component="ComposerReviewFrame">
      <div className="smarty-composer-review-copy">
        <h2>{label}</h2>
        <p>
          Real `AIInput` component with stable test IDs, attachment states, and
          shared Agent Elements motion timing.
        </p>
      </div>
      <AIInput
        attachments={activeAttachments}
        disabled={disabled}
        isLoading={isLoading}
        onAttachmentRemove={(attachmentId) => {
          setActiveAttachments((items) => items.filter((item) => item.id !== attachmentId));
        }}
        onCancel={() => setSentMessage('cancel requested')}
        onChange={setValue}
        onSend={(message) => setSentMessage(message)}
        placeholder={placeholder}
        simpleMode={simpleMode}
        value={value}
      />
      <div className="smarty-composer-review-status" data-testid="composer-review-status">
        <span>{statusLabel}</span>
        <strong>{sentMessage ?? 'none'}</strong>
      </div>
      {statusTone !== 'neutral' && (
        <div className="smarty-composer-review-message" data-status-tone={statusTone}>
          <strong>{statusTone === 'error' ? 'Send failed' : 'Ready to retry'}</strong>
          <span>
            {statusTone === 'error'
              ? 'The composer keeps the draft, attachments, and focus target visible after a failed request.'
              : 'Recovery keeps the retry path inside the same production composer controls.'}
          </span>
        </div>
      )}
    </article>
  );
}

function ComposerStateGrid({ scopeMotion }: { scopeMotion?: 'slow' | 'reduced' }) {
  return (
    <div className="smarty-composer-state-grid" data-motion={scopeMotion}>
      <ComposerFrame
        focusOnMount
        initialValue="Review the composer focus and submit timing before this becomes a workflow baseline."
        label="Focused draft"
      />
      <ComposerFrame
        attachments={sampleAttachments}
        initialValue="Attach the proof packet and compare the Figma frame to the running renderer."
        label="Attachments"
      />
      <ComposerFrame
        initialValue="Publishing visual proof..."
        isLoading
        label="Submitting"
      />
      <ComposerFrame
        disabled
        initialValue=""
        label="Disabled"
        placeholder="Composer locked while session is reconnecting"
      />
    </div>
  );
}

export const ComposerStateMatrix: Story = {
  render: () => (
    <ComposerShell label="state matrix">
      <ComposerStateGrid />
    </ComposerShell>
  ),
};

export const SlowMotionReview: Story = {
  render: () => (
    <ComposerShell label="slow" scopeMotion="slow">
      <ComposerStateGrid scopeMotion="slow" />
    </ComposerShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <ComposerShell label="reduced" scopeMotion="reduced">
      <ComposerStateGrid scopeMotion="reduced" />
    </ComposerShell>
  ),
};

export const SimpleMobileMode: Story = {
  render: () => (
    <ComposerShell label="simple">
      <div className="smarty-composer-mobile-frame">
        <ComposerFrame
          initialValue="Mobile-sized composer keeps 16px text, safe-area padding, and the same motion tokens."
          label="Simple mode"
          simpleMode
        />
      </div>
    </ComposerShell>
  ),
};

export const LongOverflowErrorRecoveryState: Story = {
  render: () => (
    <ComposerShell label="overflow + recovery">
      <div className="smarty-composer-stress-frame">
        <ComposerFrame
          attachments={[
            ...sampleAttachments,
            {
              addedAt: 1779868810000,
              filename: 'deeply-nested-agent-proof-packet-with-a-very-long-name-for-overflow-review.md',
              filepath:
                '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration/forks/nimbalyst/output/design-review-bundle/proof-packs/agent-input-composer-long-overflow-error-recovery.md',
              id: 'long-proof-packet',
              mimeType: 'text/markdown',
              size: 18422,
              type: 'document',
            },
          ]}
          focusOnMount
          initialValue={[
            'Retry the failed design pass after the Storybook iframe disconnected, preserving this long prompt without horizontal scroll.',
            'Target: agent-input-composer. Please inspect focus rings, attachment chips, cancel/send affordances, and wrapping around an extremely long token:',
            'agent_input_composer_retry_after_failed_send_with_long_unbroken_context_identifier_2026_05_28_surface_packet_review',
          ].join('\n')}
          label="Failed send recovery"
          placeholder="Retry the last composer request"
          statusLabel="recovery state"
          statusTone="error"
        />
      </div>
    </ComposerShell>
  ),
};
