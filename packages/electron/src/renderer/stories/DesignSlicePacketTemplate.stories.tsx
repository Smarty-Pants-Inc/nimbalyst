import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

const packetTemplateSourceFiles = [
  'docs/design-iteration-slice-template.md',
  'docs/design-iteration-source-map.json',
  'docs/design-iteration-source-map.md',
  'docs/design-iteration-workflow-ledger.md',
  'docs/design-iteration-workflow-review.md',
  'scripts/design-slice-packet.cjs',
  'packages/electron/src/renderer/stories/DesignSlicePacketTemplate.stories.tsx',
  'packages/electron/src/renderer/stories/DesignWorkflowReviewHub.stories.tsx',
  'packages/electron/.storybook/preview.css',
];

const packetSummary = [
  ['packet id', 'kebab-case'],
  ['Paul lane', 'reviewable'],
  ['agent lane', 'traceable'],
  ['proof gate', 'fresh'],
  ['claim state', 'bounded'],
] as const;

const packetFields = [
  {
    field: 'Slice id',
    human: 'Readable name appears in Storybook, Figma, and proof labels.',
    agent: 'Stable id joins source-map JSON, story metadata, and plugin data.',
  },
  {
    field: 'Boundary',
    human: 'The exact product surface or workflow artifact under review is visible.',
    agent: 'Component, CSS, fixture, and docs ownership are listed before edits.',
  },
  {
    field: 'State matrix',
    human: 'Normal, compact, overflow, loading, error, theme, and reduced states are visible.',
    agent: 'Every state has a story id, selector target, and proof command.',
  },
  {
    field: 'Motion',
    human: 'Timing can be reviewed at normal, slow, and reduced settings.',
    agent: 'Tokens and video or trace artifacts are mapped before approval claims.',
  },
  {
    field: 'Decision gate',
    human: 'Accept or revise prompts are tied to concrete visual choices.',
    agent: 'Paul acceptance is recorded explicitly; optional audit is separate and only used on request.',
  },
] as const;

const proofRoutes = [
  {
    route: 'Packet generator',
    artifact: 'Paul and agent handoff markdown',
    check: 'source-map-driven packet output',
  },
  {
    route: 'Storybook',
    artifact: 'state matrix iframe',
    check: 'build plus clean console',
  },
  {
    route: 'Playwright',
    artifact: 'screenshot or video',
    check: 'nonblank, unclipped, correct theme',
  },
  {
    route: 'Figma',
    artifact: 'packet surface node',
    check: 'shared plugin data points back to manifest',
  },
  {
    route: 'Source map',
    artifact: 'JSON and markdown row',
    check: 'verifier joins source, selectors, stories, proof',
  },
  {
    route: 'Decision journal',
    artifact: 'ledger entry',
    check: 'open gates and non-claims remain visible',
  },
] as const;

const nonClaims = [
  'Storybook existence does not prove Paul accepted the design.',
  'Figma proof does not become production source.',
  'Chromatic snapshots do not prove motion approval.',
  'Clean tests do not prove the Paul packet is usable.',
  'Source mapping evidence remains the milestone mapping path unless Paul reopens real Code Connect.',
] as const;

const meta = {
  title: 'Design Workflow/Slice Packet Template',
  parameters: {
    designWorkflow: {
      sourceMapId: 'design-slice-packet-template',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: packetTemplateSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '71:2',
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
        '[data-testid="design-slice-packet-template"]',
        '[data-testid="design-slice-packet-checklist"]',
        '[data-testid="design-slice-human-review-packet"]',
        '[data-testid="design-slice-agent-handoff-packet"]',
        '[data-testid="design-slice-packet-stress"]',
        '[data-testid="design-slice-packet-motion-trace"]',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-slice-template/slice-template-checklist.png',
        'output/playwright/design-iteration-slice-template/slice-template-agent-handoff.png',
        'output/playwright/design-iteration-slice-template/slice-template-compact-empty-error-loading-overflow.png',
        'output/playwright/design-iteration-slice-template/slice-template-motion-trace.webm',
      ],
      proofTargets: [
        'repeatable packet authoring checklist',
        'Paul visual decision packet shape',
        'agent handoff and false-completion guardrails',
        'compact packet viewport stress',
        'empty proof packet state',
        'error recovery and blocked gate state',
        'loading progress while packet regenerates',
        'long command and proof path overflow stress',
        'motion video trace',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function PacketShell({
  children,
  label,
  layout,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  layout?: 'compact';
  scopeMotion?: 'slow';
}) {
  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-packet-template-surface smarty-motion-scope"
        data-component="DesignSlicePacketTemplate"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="design-slice-packet-template"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Design Slice Packet Template</h1>
            <p>
              Reusable packet shape for turning one Smarty Code design request into
              Paul-readable artifacts and agent-reproducible source evidence.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        <div className="smarty-packet-template-summary" aria-label="packet template summary">
          {packetSummary.map(([labelText, value]) => (
            <div className="smarty-packet-template-summary-item" key={labelText}>
              <span>{labelText}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        {children}
      </section>
    </main>
  );
}

function PacketFieldTable() {
  return (
    <section
      className="smarty-packet-template-panel"
      data-component="DesignSlicePacketChecklist"
      data-testid="design-slice-packet-checklist"
    >
      <div className="smarty-packet-template-header">
        <span>Field</span>
        <span>Paul design lane</span>
        <span>Agent handoff lane</span>
      </div>
      <div className="smarty-packet-template-rows">
        {packetFields.map((row) => (
          <article className="smarty-packet-template-row" key={row.field}>
            <strong>{row.field}</strong>
            <p>{row.human}</p>
            <p>{row.agent}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function HumanReviewPacketView() {
  return (
    <div
      className="smarty-packet-template-grid"
      data-component="DesignSliceHumanReviewPacket"
      data-testid="design-slice-human-review-packet"
    >
      <section className="smarty-packet-template-panel">
        <div className="smarty-packet-template-section-title">
          <span>Paul packet</span>
          <strong>visual first</strong>
        </div>
        <div className="smarty-packet-template-card-list">
          <article>
            <span>Choose</span>
            <strong>One surface and one decision</strong>
            <p>Keep each pass small enough that Paul can accept or revise a concrete state matrix.</p>
          </article>
          <article>
            <span>Show</span>
            <strong>Story, Figma node, proof artifact</strong>
            <p>Use labels and stable paths so the review does not depend on log reading.</p>
          </article>
          <article>
            <span>Ask</span>
            <strong>Accept, revise, or defer</strong>
            <p>Attach the question to visible density, contrast, motion, hierarchy, or interaction details.</p>
          </article>
        </div>
      </section>
      <section className="smarty-packet-template-panel">
        <div className="smarty-packet-template-section-title">
          <span>Open gates</span>
          <strong>visible</strong>
        </div>
        <div className="smarty-packet-template-claim-list">
          {nonClaims.map((claim) => (
            <div key={claim}>{claim}</div>
          ))}
        </div>
      </section>
    </div>
  );
}

function AgentHandoffPacketView() {
  return (
    <section
      className="smarty-packet-template-panel"
      data-component="DesignSliceAgentHandoffPacket"
      data-testid="design-slice-agent-handoff-packet"
    >
      <div className="smarty-packet-template-section-title">
        <span>Agent handoff packet</span>
        <strong>proof route</strong>
      </div>
      <div className="smarty-packet-proof-grid">
        {proofRoutes.map((route) => (
          <article className="smarty-packet-proof-card" key={route.route}>
            <span>{route.route}</span>
            <strong>{route.artifact}</strong>
            <p>{route.check}</p>
          </article>
        ))}
      </div>
      <div className="smarty-packet-command-strip" aria-label="required packet commands">
        <code>node scripts/design-slice-packet.cjs design-slice-packet-template</code>
        <code>npm run typecheck --workspace packages/electron</code>
        <code>npm run build-storybook --workspace packages/electron</code>
        <code>node scripts/verify-design-iteration-source-map.cjs</code>
      </div>
    </section>
  );
}

function PacketStressStates() {
  const longCommand = 'node scripts/design-slice-packet.cjs design-slice-packet-template --format json --surface design-slice-packet-template --include-proof-artifacts --include-motion-tokens --include-paul-decision-guardrails';

  return (
    <div className="smarty-packet-template-stress-grid" data-testid="design-slice-packet-stress">
      <PacketFieldTable />
      <section className="smarty-packet-template-panel">
        <div className="smarty-packet-template-section-title">
          <span>Packet states</span>
          <strong>edge cases</strong>
        </div>
        <div className="smarty-packet-template-status-grid">
          <article className="smarty-packet-template-status-card" data-status="empty">
            <strong>No Paul note recorded yet</strong>
            <p>Empty packet state keeps the accept/revise/defer gate visibly pending.</p>
          </article>
          <article className="smarty-packet-template-status-card" data-status="error">
            <strong>Blocked source-map join</strong>
            <p>Packet generation stops on missing story, selector, or proof evidence instead of filling gaps with prose.</p>
          </article>
          <article className="smarty-packet-template-status-card" data-status="loading">
            <span className="smarty-packet-template-progress-dot" />
            <div>
              <strong>Regenerating focused packet</strong>
              <p>Source files, proof artifacts, and motion tokens are being reconciled.</p>
            </div>
          </article>
          <article className="smarty-packet-template-status-card" data-status="long">
            <strong>Long command wraps cleanly</strong>
            <code>{longCommand}</code>
          </article>
        </div>
      </section>
    </div>
  );
}

function PacketMotionTrace() {
  return (
    <div className="smarty-packet-template-motion-grid" data-testid="design-slice-packet-motion-trace">
      <AgentHandoffPacketView />
      <article className="smarty-packet-template-motion-card">
        <span className="smarty-packet-template-progress-dot" />
        <div>
          <strong>Packet regeneration motion trace</strong>
          <p>
            The template only uses motion to expose progress and focus state;
            source evidence and Paul decisions remain textual and reviewable.
          </p>
        </div>
      </article>
    </div>
  );
}

export const PacketAuthoringChecklist: Story = {
  render: () => (
    <PacketShell label="checklist">
      <PacketFieldTable />
    </PacketShell>
  ),
};

export const HumanReviewPacket: Story = {
  render: () => (
    <PacketShell label="Paul packet">
      <HumanReviewPacketView />
    </PacketShell>
  ),
};

export const CompactEmptyErrorLoadingOverflow: Story = {
  render: () => (
    <PacketShell label="compact empty error loading overflow" layout="compact" scopeMotion="slow">
      <PacketStressStates />
    </PacketShell>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <PacketShell label="motion trace" scopeMotion="slow">
      <PacketMotionTrace />
    </PacketShell>
  ),
};

export const AgentHandoffPacket: Story = {
  render: () => (
    <PacketShell label="agent handoff">
      <AgentHandoffPacketView />
    </PacketShell>
  ),
};
