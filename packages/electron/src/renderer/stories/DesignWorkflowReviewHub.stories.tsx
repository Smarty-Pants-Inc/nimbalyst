import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

type SurfaceStatus = 'running-app' | 'motion' | 'storybook' | 'figma-proof' | 'blocked';
type SurfaceDecision = 'accepted' | 'deferred' | 'pending';

type ReviewSurface = {
  id: string;
  name: string;
  boundary: string;
  figmaNode: string;
  storyIds: string[];
  proofCount: number;
  sourceCount: number;
  statuses: SurfaceStatus[];
  primaryProof: string;
  nextAction?: string;
};

const workflowSourceFiles = [
  'docs/design-iteration-workflow-goal.md',
  'docs/design-iteration-workflow-rider.md',
  'docs/design-iteration-workflow-ledger.md',
  'docs/design-iteration-workflow-review.md',
  'docs/design-iteration-source-map.json',
  'docs/design-iteration-source-map.md',
  'scripts/design-review-hub-proof-refresh.cjs',
  'packages/electron/src/renderer/stories/DesignWorkflowReviewHub.stories.tsx',
  'packages/electron/.storybook/preview.css',
];

const reviewSurfaces: ReviewSurface[] = [
  {
    id: 'agent-elements-transcript-running-app',
    name: 'Running App Agent Elements Transcript',
    boundary: 'built renderer transcript and tool cards',
    figmaNode: '5:15',
    storyIds: [
      'design-workflow-agent-elements-transcript-slice--daily-driver-flow',
      'design-workflow-agent-elements-transcript-slice--approval-and-plan',
      'design-workflow-agent-elements-transcript-slice--overflow-and-long-text',
      'design-workflow-agent-elements-transcript-slice--empty-transcript-state',
      'design-workflow-agent-elements-transcript-slice--error-recovery-state',
    ],
    proofCount: 8,
    sourceCount: 11,
    statuses: ['running-app', 'storybook', 'figma-proof'],
    primaryProof: 'output/design-lab/agent-elements-running-app/live-preview-agent-mode-dark.png',
  },
  {
    id: 'agent-elements-motion-lab',
    name: 'Storybook Motion Lab / Agent Elements',
    boundary: 'Agent Elements motion tokens and proof',
    figmaNode: '5:25',
    storyIds: [
      'design-workflow-motion-lab-agent-elements--normal-motion',
      'design-workflow-motion-lab-agent-elements--slow-motion-review',
      'design-workflow-motion-lab-agent-elements--reduced-motion-snapshot',
      'design-workflow-motion-lab-agent-elements--compact-overflow-review',
      'design-workflow-motion-lab-agent-elements--empty-error-recovery-review',
    ],
    proofCount: 5,
    sourceCount: 8,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-motion-lab/motion-lab.webm',
  },
  {
    id: 'agent-input-composer',
    name: 'Agent Input Composer',
    boundary: 'production AIInput composer states',
    figmaNode: '13:2',
    storyIds: [
      'design-workflow-agent-input-composer-slice--composer-state-matrix',
      'design-workflow-agent-input-composer-slice--slow-motion-review',
      'design-workflow-agent-input-composer-slice--reduced-motion-snapshot',
      'design-workflow-agent-input-composer-slice--simple-mobile-mode',
      'design-workflow-agent-input-composer-slice--long-overflow-error-recovery-state',
    ],
    proofCount: 5,
    sourceCount: 5,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-composer-lab/composer-state-matrix.png',
    nextAction: 'raw HTML-to-design capture remains useful if editable layer inspection is needed',
  },
  {
    id: 'files-edited-sidebar',
    name: 'Files Edited Sidebar',
    boundary: 'runtime and Electron files-edited sidebars',
    figmaNode: '20:2',
    storyIds: [
      'design-workflow-files-edited-sidebar-slice--files-edited-state-matrix',
      'design-workflow-files-edited-sidebar-slice--reduced-motion-snapshot',
      'design-workflow-files-edited-sidebar-slice--compact-loading-error-state',
    ],
    proofCount: 4,
    sourceCount: 8,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-files-edited-lab/files-edited-state-matrix.png',
  },
  {
    id: 'runtime-health-smarty-server',
    name: 'Runtime Health / Smarty Server',
    boundary: 'server health, workspace summary, model config',
    figmaNode: '25:2',
    storyIds: [
      'design-workflow-runtime-health-smarty-server--runtime-health-state-matrix',
      'design-workflow-runtime-health-smarty-server--reduced-motion-snapshot',
      'design-workflow-runtime-health-smarty-server--compact-loading-empty-state',
    ],
    proofCount: 4,
    sourceCount: 10,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-runtime-health-lab/runtime-health-state-matrix.png',
  },
  {
    id: 'agent-mode-shell',
    name: 'Agent Mode Shell',
    boundary: 'workstream panel, editor tabs, session tabs, files sidebar',
    figmaNode: '28:2',
    storyIds: [
      'design-workflow-agent-mode-shell-slice--agent-mode-shell-state-matrix',
      'design-workflow-agent-mode-shell-slice--reduced-motion-snapshot',
      'design-workflow-agent-mode-shell-slice--compact-overflow-review',
      'design-workflow-agent-mode-shell-slice--empty-loading-error-recovery',
    ],
    proofCount: 5,
    sourceCount: 17,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-state-matrix.png',
  },
  {
    id: 'approvals-interrupts-prompts',
    name: 'Approvals and Interrupts Prompt Slice',
    boundary: 'tool permissions, questions, plan exit, commit proposal',
    figmaNode: '34:2',
    storyIds: [
      'design-workflow-approvals-and-interrupts-prompt-slice--approvals-interrupts-state-matrix',
      'design-workflow-approvals-and-interrupts-prompt-slice--reduced-motion-snapshot',
      'design-workflow-approvals-and-interrupts-prompt-slice--compact-loading-empty-error-state',
    ],
    proofCount: 4,
    sourceCount: 10,
    statuses: ['storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-approvals-lab/approvals-interrupts-state-matrix.png',
  },
  {
    id: 'terminal-editor-handoff',
    name: 'Terminal and Editor Handoff',
    boundary: 'terminal execution, Monaco diff approval, editor proof',
    figmaNode: '41:2',
    storyIds: [
      'design-workflow-terminal-and-editor-handoff-slice--terminal-editor-handoff-state-matrix',
      'design-workflow-terminal-and-editor-handoff-slice--reduced-motion-snapshot',
      'design-workflow-terminal-and-editor-handoff-slice--compact-empty-error-overflow-state',
      'design-workflow-terminal-and-editor-handoff-slice--empty-terminal-queue-state',
    ],
    proofCount: 5,
    sourceCount: 17,
    statuses: ['storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-terminal-editor-handoff-lab/terminal-editor-handoff-state-matrix.png',
  },
  {
    id: 'agent-elements-remotion-review',
    name: 'Remotion Programmatic Motion Review',
    boundary: 'frame-accurate programmatic review surface for Motion recipes',
    figmaNode: 'code native',
    storyIds: [
      'design-workflow-motion-lab-remotion-programmatic-review--programmatic-review-player',
      'design-workflow-motion-lab-remotion-programmatic-review--slow-timing-review',
      'design-workflow-motion-lab-remotion-programmatic-review--reduced-motion-review',
      'design-workflow-motion-lab-remotion-programmatic-review--long-overflow-review',
      'design-workflow-motion-lab-remotion-programmatic-review--empty-state-review',
      'design-workflow-motion-lab-remotion-programmatic-review--error-recovery-review',
      'design-workflow-motion-lab-remotion-programmatic-review--compact-responsive-review',
    ],
    proofCount: 2,
    sourceCount: 11,
    statuses: ['motion', 'storybook'],
    primaryProof: 'packages/electron/output/remotion/agent-elements-programmatic-motion-review.png',
    nextAction: 'review frame-accurate Motion recipe timing before production promotion',
  },
  {
    id: 'rive-authored-animation-review',
    name: 'Rive Authored Animation Review',
    boundary: 'Rive intake, state machine, fallback, runtime boundary',
    figmaNode: '47:2',
    storyIds: [
      'design-workflow-motion-lab-rive-authored-animation--asset-intake-matrix',
      'design-workflow-motion-lab-rive-authored-animation--reduced-motion-fallback',
      'design-workflow-motion-lab-rive-authored-animation--state-machine-spec',
      'design-workflow-motion-lab-rive-authored-animation--compact-empty-overflow-review',
      'design-workflow-motion-lab-rive-authored-animation--motion-trace-review',
    ],
    proofCount: 5,
    sourceCount: 8,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-rive-lab/rive-asset-intake-matrix.png',
    nextAction: 'no product .riv asset is approved or committed yet',
  },
  {
    id: 'provider-setup-settings',
    name: 'Provider Setup / Settings',
    boundary: 'provider auth panels and project overrides',
    figmaNode: '52:2',
    storyIds: [
      'design-workflow-provider-setup-settings--provider-setup-state-matrix',
      'design-workflow-provider-setup-settings--reduced-motion-snapshot',
      'design-workflow-provider-setup-settings--compact-empty-overflow-recovery',
      'design-workflow-provider-setup-settings--loading-progress-motion-trace',
    ],
    proofCount: 6,
    sourceCount: 12,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-provider-setup-lab/provider-setup-state-matrix.png',
  },
  {
    id: 'unified-ai-controls',
    name: 'Unified AI Controls',
    boundary: 'model selector, slash commands, prompt queue, voice command, todo controls',
    figmaNode: '83:2',
    storyIds: [
      'design-workflow-unified-ai-controls-slice--controls-state-matrix',
      'design-workflow-unified-ai-controls-slice--reduced-motion-snapshot',
      'design-workflow-unified-ai-controls-slice--compact-overflow-empty-recovery',
      'design-workflow-unified-ai-controls-slice--loading-progress-motion-trace',
    ],
    proofCount: 6,
    sourceCount: 14,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-state-matrix.png',
    nextAction: 'source mapping evidence is accepted for this milestone',
  },
  {
    id: 'workspace-navigation',
    name: 'Workspace Navigation',
    boundary: 'project rail, workspace summary, file tree, filters, git status, loading',
    figmaNode: '87:2',
    storyIds: [
      'design-workflow-workspace-navigation-slice--workspace-navigation-state-matrix',
      'design-workflow-workspace-navigation-slice--reduced-motion-snapshot',
      'design-workflow-workspace-navigation-slice--empty-error-overflow-review',
      'design-workflow-workspace-navigation-slice--motion-trace-review',
    ],
    proofCount: 5,
    sourceCount: 14,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-workspace-navigation/workspace-navigation-state-matrix.png',
    nextAction: 'review daily-driver navigation density, file-tree clarity, and cross-project activity badges',
  },
  {
    id: 'quick-open-palettes',
    name: 'Quick Open Palettes',
    boundary: 'file, project, session, and prompt command palettes',
    figmaNode: '93:2',
    storyIds: [
      'design-workflow-quick-open-slice--quick-open-state-matrix',
      'design-workflow-quick-open-slice--reduced-motion-snapshot',
      'design-workflow-quick-open-slice--compact-responsive-snapshot',
      'design-workflow-quick-open-slice--empty-loading-recovery-state',
    ],
    proofCount: 6,
    sourceCount: 14,
    statuses: ['storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-quick-open/quick-open-state-matrix.png',
    nextAction: 'review palette density, content-search snippets, status badges, and keyboard hint clarity',
  },
  {
    id: 'foundations-tokens-themes',
    name: 'Foundations / Tokens and Themes',
    boundary: 'runtime theme variables, Agent Elements aliases, motion tokens',
    figmaNode: '60:2',
    storyIds: [
      'design-workflow-foundations-tokens-and-themes--foundations-state-matrix',
      'design-workflow-foundations-tokens-and-themes--reduced-motion-snapshot',
      'design-workflow-foundations-tokens-and-themes--theme-system-matrix',
      'design-workflow-foundations-tokens-and-themes--compact-stress-states',
      'design-workflow-foundations-tokens-and-themes--motion-trace-review',
    ],
    proofCount: 5,
    sourceCount: 13,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-foundations-lab/foundations-state-matrix.png',
  },
  {
    id: 'meta-agent-delegation',
    name: 'Meta Agent Delegation',
    boundary: 'delegated-agent dashboard, child-session transcript supervision, escalation states, timeline overlay',
    figmaNode: '101:2',
    storyIds: [
      'design-workflow-meta-agent-delegation-slice--delegation-state-matrix',
      'design-workflow-meta-agent-delegation-slice--timeline-overlay',
      'design-workflow-meta-agent-delegation-slice--reduced-motion-snapshot',
      'design-workflow-meta-agent-delegation-slice--compact-loading-overflow-review',
      'design-workflow-meta-agent-delegation-slice--motion-trace-review',
    ],
    proofCount: 6,
    sourceCount: 9,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-meta-agent-delegation/meta-agent-delegation-state-matrix.png',
    nextAction: 'review delegated-agent supervision density, escalation clarity, and timeline scanability',
  },
  {
    id: 'design-workflow-review-hub',
    name: 'Design Workflow Review Hub',
    boundary: 'designer-plus-agent cockpit, agent trace matrix, proof bundle, acceptance gates',
    figmaNode: '70:2',
    storyIds: [
      'design-workflow-review-hub--surface-index',
      'design-workflow-review-hub--human-review-queue',
      'design-workflow-review-hub--agent-trace-matrix',
      'design-workflow-review-hub--compact-empty-loading-overflow',
      'design-workflow-review-hub--motion-trace-review',
    ],
    proofCount: 20,
    sourceCount: 28,
    statuses: ['motion', 'storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-review-hub/review-hub-surface-index.png',
    nextAction: 'use the hub as the solo designer-plus-agent decision cockpit, not as a multi-human review queue',
  },
  {
    id: 'design-slice-packet-template',
    name: 'Design Slice Packet Template',
    boundary: 'repeatable Paul decision and agent handoff packet shape',
    figmaNode: '71:2',
    storyIds: [
      'design-workflow-slice-packet-template--packet-authoring-checklist',
      'design-workflow-slice-packet-template--human-review-packet',
      'design-workflow-slice-packet-template--agent-handoff-packet',
      'design-workflow-slice-packet-template--compact-empty-error-loading-overflow',
      'design-workflow-slice-packet-template--motion-trace-review',
    ],
    proofCount: 7,
    sourceCount: 9,
    statuses: ['storybook', 'figma-proof'],
    primaryProof: 'output/playwright/design-iteration-slice-template/slice-template-checklist.png',
    nextAction: 'use this packet as the first artifact for each new design iteration slice',
  },
];

const proofTotals = reviewSurfaces.reduce(
  (totals, surface) => {
    totals.stories += surface.storyIds.length;
    totals.proofs += surface.proofCount;
    totals.sources += surface.sourceCount;
    return totals;
  },
  { stories: 0, proofs: 0, sources: 0 },
);

const pendingSurfaceIds = new Set(['design-workflow-review-hub', 'design-slice-packet-template']);
const deferredSurfaceIds = new Set(['rive-authored-animation-review']);
const decisionForSurface = (surface: ReviewSurface): SurfaceDecision => {
  if (pendingSurfaceIds.has(surface.id)) return 'pending';
  if (deferredSurfaceIds.has(surface.id)) return 'deferred';
  return 'accepted';
};
const pendingSurfaces = reviewSurfaces.filter((surface) => decisionForSurface(surface) === 'pending');
const workflowToolingPendingCount = pendingSurfaces.filter((surface) => surface.id.startsWith('design-')).length;

const statusLabels: Record<SurfaceStatus, string> = {
  'running-app': 'running app',
  motion: 'motion',
  storybook: 'storybook',
  'figma-proof': 'figma',
  blocked: 'blocked',
};

function proofArtifactLabel(surface: ReviewSurface) {
  if (surface.primaryProof.endsWith('.webm')) return 'video proof ready';
  if (surface.primaryProof.endsWith('.png')) return 'screenshot proof ready';
  return 'proof artifact ready';
}

const meta = {
  title: 'Design Workflow/Review Hub',
  parameters: {
    designWorkflow: {
      sourceMapId: 'design-workflow-review-hub',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: workflowSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '70:2',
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
        '[data-testid="design-workflow-review-hub"]',
        '[data-testid="design-workflow-surface-index"]',
        '[data-testid="design-workflow-agent-trace-matrix"]',
        '[data-testid="design-workflow-human-review-queue"]',
        '[data-testid="design-workflow-review-hub-stress"]',
        '[data-testid="design-workflow-review-hub-motion-trace"]',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-review-hub/review-hub-surface-index.png',
        'output/playwright/design-iteration-review-hub/review-hub-agent-trace.png',
        'output/playwright/design-iteration-review-hub/review-hub-compact-empty-loading-overflow.png',
        'output/playwright/design-iteration-review-hub/review-hub-motion-trace.webm',
      ],
      proofTargets: [
        'Paul decision entry point',
        'agent traceability across surfaces',
        'Source mapping evidence remains visible',
        'Figma packet node and proof artifact coverage',
        'compact workflow cockpit stress',
        'empty annotation and revision queue state',
        'loading progress while proof bundle regenerates',
        'error recovery when proof bundle or hosted review is stale',
        'long proof URL overflow stress',
        'motion video trace',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ReviewHubShell({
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
        className="smarty-storybook-surface smarty-review-hub-surface smarty-motion-scope"
        data-component="DesignWorkflowReviewHub"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="design-workflow-review-hub"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Design Workflow Review Hub</h1>
            <p>
              Surface index for design decisions and agent traceability across
              Storybook, Figma packet nodes, source files, motion tokens, and
              proof artifacts.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        <SummaryStrip />
        {children}
      </section>
    </main>
  );
}

function SummaryStrip() {
  const summaryItems = [
    ['surfaces', reviewSurfaces.length.toString()],
    ['stories', proofTotals.stories.toString()],
    ['proof artifacts', proofTotals.proofs.toString()],
    ['source refs', proofTotals.sources.toString()],
    ['code connect', 'waived'],
  ] as const;

  return (
    <div className="smarty-review-hub-summary" aria-label="workflow proof summary">
      {summaryItems.map(([label, value]) => (
        <div className="smarty-review-hub-summary-item" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function StatusRail({ statuses }: { statuses: SurfaceStatus[] }) {
  return (
    <div className="smarty-review-hub-status-rail" aria-label="surface status">
      {statuses.map((status) => (
        <span data-status={status} key={status}>
          {statusLabels[status]}
        </span>
      ))}
    </div>
  );
}

function SurfaceIndexTable({ surfaces = reviewSurfaces }: { surfaces?: ReviewSurface[] }) {
  return (
    <section
      className="smarty-review-hub-panel"
      data-component="DesignWorkflowSurfaceIndex"
      data-testid="design-workflow-surface-index"
    >
      <div className="smarty-review-hub-panel-header">
        <span>Surface</span>
        <span>Boundary</span>
        <span>Node</span>
        <span>Evidence</span>
      </div>
      <div className="smarty-review-hub-table">
        {surfaces.map((surface) => (
          <article className="smarty-review-hub-row" data-surface-id={surface.id} key={surface.id}>
            <div className="smarty-review-hub-surface-name">
              <strong>{surface.name}</strong>
              <code>{surface.id}</code>
            </div>
            <div className="smarty-review-hub-boundary">
              <span>{surface.boundary}</span>
              <StatusRail statuses={surface.statuses} />
            </div>
            <div className="smarty-review-hub-node">
              <code>{surface.figmaNode}</code>
            </div>
            <div className="smarty-review-hub-evidence">
              <span>{surface.storyIds.length} stories</span>
              <span>{surface.proofCount} proofs</span>
              <span>{surface.sourceCount} sources</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function HumanReviewQueueView() {
  const queue = pendingSurfaces;

  return (
    <div
      className="smarty-review-hub-grid"
      data-component="DesignWorkflowHumanReviewQueue"
      data-testid="design-workflow-human-review-queue"
    >
      <section className="smarty-review-hub-panel">
        <div className="smarty-review-hub-section-title">
          <span>Surface decision queue</span>
          <strong>{queue.length} surfaces</strong>
        </div>
        <div className="smarty-review-hub-queue">
          {queue.map((surface) => (
            <article className="smarty-review-hub-queue-item" data-primary-proof={surface.primaryProof} key={surface.id}>
              <div>
                <strong>{surface.name}</strong>
                <p>{surface.nextAction ?? surface.boundary}</p>
              </div>
              <span className="smarty-review-hub-proof-pill">{proofArtifactLabel(surface)}</span>
            </article>
          ))}
        </div>
      </section>
      <section className="smarty-review-hub-panel">
        <div className="smarty-review-hub-section-title">
          <span>Decision posture</span>
          <strong>delegated baseline</strong>
        </div>
        <div className="smarty-review-hub-gates">
          <div>
            <span>Workflow acceptance</span>
            <strong>delegated proxy accepted</strong>
          </div>
          <div>
            <span>Surface decisions</span>
            <strong>{workflowToolingPendingCount} workflow-tooling surfaces pending</strong>
          </div>
          <div>
            <span>Source mapping</span>
            <strong>local equivalent satisfied</strong>
          </div>
          <div>
            <span>Electron Live/source-HMR</span>
            <strong>guarded technical gap</strong>
          </div>
          <div>
            <span>Rive product asset</span>
            <strong>deferred future lane</strong>
          </div>
        </div>
      </section>
    </div>
  );
}

function AgentTraceMatrixView() {
  return (
    <section
      className="smarty-review-hub-panel"
      data-component="DesignWorkflowAgentTraceMatrix"
      data-testid="design-workflow-agent-trace-matrix"
    >
      <div className="smarty-review-hub-section-title">
        <span>Agent trace matrix</span>
        <strong>source to proof</strong>
      </div>
      <div className="smarty-review-hub-trace-list">
        {reviewSurfaces.map((surface) => (
          <article
            className="smarty-review-hub-trace-row"
            data-primary-proof={surface.primaryProof}
            data-primary-story={surface.storyIds[0]}
            key={surface.id}
          >
            <div>
              <strong>{surface.name}</strong>
              <p>{surface.boundary}</p>
            </div>
            <div>
              <span>primary story</span>
              <strong>{surface.storyIds.length} states mapped</strong>
            </div>
            <div>
              <span>primary proof</span>
              <strong>{proofArtifactLabel(surface)}</strong>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ReviewHubStressStates() {
  const longProofRoute = 'Annotation Board route with surface, starter, proof pin, decision context, and return target preserved for this Review Hub pass.';

  return (
    <div className="smarty-review-hub-stress-grid" data-testid="design-workflow-review-hub-stress">
      <SurfaceIndexTable surfaces={reviewSurfaces.slice(0, 6)} />
      <section className="smarty-review-hub-panel">
        <div className="smarty-review-hub-section-title">
          <span>Queue states</span>
          <strong>solo workflow</strong>
        </div>
        <div className="smarty-review-hub-status-grid">
          <article className="smarty-review-hub-status-card" data-status="empty">
            <strong>No queued revisions recorded</strong>
            <p>Empty remains a first-class state so generated reports cannot pretend a Paul note exists.</p>
          </article>
          <article className="smarty-review-hub-status-card" data-status="loading">
            <span className="smarty-review-hub-progress-dot" />
            <div>
              <strong>Regenerating proof bundle</strong>
              <p>Coverage, motion, readiness, and acceptance packets are refreshing from the source map.</p>
            </div>
          </article>
          <article className="smarty-review-hub-status-card" data-status="error">
            <strong>Hosted review is stale</strong>
            <p>Recovery keeps the local Storybook proof current while Chromatic waits for explicit publish approval.</p>
          </article>
          <article className="smarty-review-hub-status-card" data-status="long">
            <strong>Long proof route wraps cleanly</strong>
            <p>{longProofRoute}</p>
          </article>
        </div>
      </section>
    </div>
  );
}

function ReviewHubMotionTrace() {
  return (
    <div className="smarty-review-hub-motion-grid" data-testid="design-workflow-review-hub-motion-trace">
      <AgentTraceMatrixView />
      <article className="smarty-review-hub-motion-card">
        <span className="smarty-review-hub-progress-dot" />
        <div>
          <strong>Workflow proof refresh trace</strong>
          <p>
            The Review Hub motion path is limited to progress and focus
            affordances around source-backed proof regeneration. Remotion proof
            remains the global programmatic motion review lane.
          </p>
        </div>
      </article>
    </div>
  );
}

export const SurfaceIndex: Story = {
  render: () => (
    <ReviewHubShell label="surface index">
      <SurfaceIndexTable />
    </ReviewHubShell>
  ),
};

export const HumanReviewQueue: Story = {
  render: () => (
    <ReviewHubShell label="surface decisions">
      <HumanReviewQueueView />
    </ReviewHubShell>
  ),
};

export const CompactEmptyLoadingOverflow: Story = {
  render: () => (
    <ReviewHubShell label="compact empty loading overflow" layout="compact" scopeMotion="slow">
      <ReviewHubStressStates />
    </ReviewHubShell>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <ReviewHubShell label="motion trace" scopeMotion="slow">
      <ReviewHubMotionTrace />
    </ReviewHubShell>
  ),
};

export const AgentTraceMatrix: Story = {
  render: () => (
    <ReviewHubShell label="agent trace">
      <AgentTraceMatrixView />
    </ReviewHubShell>
  ),
};
