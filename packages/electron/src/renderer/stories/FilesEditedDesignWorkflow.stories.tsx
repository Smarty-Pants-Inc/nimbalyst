import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileEditsSidebar } from '@nimbalyst/runtime/ui/AgentTranscript/components/FileEditsSidebar';
import type { FileEditSummary } from '@nimbalyst/runtime/ui/AgentTranscript/types';

const workspacePath = '/Users/paulbettner/Projects/workspaces/smarty-code/design-iteration';

const filesEditedSourceFiles = [
  'packages/runtime/src/ui/AgentTranscript/components/FileEditsSidebar.tsx',
  'packages/electron/src/renderer/components/AgentMode/FilesEditedSidebar.tsx',
  'packages/electron/src/renderer/components/AgentMode/FilesScopeDropdown.tsx',
  'packages/electron/src/renderer/components/AgentMode/GitOperationsPanel.tsx',
  'docs/FILE_WATCHING_AND_CHANGE_TRACKING.md',
  'docs/design-iteration-source-map.json',
];

const fileStatusByRelativePath = {
  'forks/nimbalyst/packages/electron/src/renderer/stories/FilesEditedDesignWorkflow.stories.tsx': {
    status: 'untracked',
  },
  'forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css': {
    status: 'modified',
  },
  'forks/nimbalyst/packages/runtime/src/ui/AIInput/AIInput.tsx': {
    status: 'modified',
  },
  'docs/design-iteration-workflow-ledger.md': {
    status: 'modified',
  },
  'docs/design-iteration-source-map.json': {
    status: 'modified',
  },
  'forks/nimbalyst/output/obsolete-proof.png': {
    status: 'deleted',
  },
  'forks/nimbalyst/packages/runtime/src/ui/AgentTranscript/components/FileEditsSidebar.tsx': {
    status: 'unchanged',
  },
} satisfies Record<string, { status: string }>;

function makeEdit(filePath: string, overrides: Partial<FileEditSummary> = {}): FileEditSummary {
  return {
    filePath,
    linkType: 'edited',
    linesAdded: 12,
    linesRemoved: 3,
    operation: 'edit',
    timestamp: '2026-05-27T07:10:00.000Z',
    ...overrides,
  };
}

const currentChanges: FileEditSummary[] = [
  makeEdit(`${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css`, {
    linesAdded: 18,
    linesRemoved: 6,
  }),
  makeEdit(`${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AIInput/AIInput.tsx`, {
    linesAdded: 15,
    linesRemoved: 2,
  }),
  makeEdit(`${workspacePath}/docs/design-iteration-workflow-ledger.md`, {
    linesAdded: 9,
    linesRemoved: 0,
  }),
  makeEdit(`${workspacePath}/forks/nimbalyst/output/obsolete-proof.png`, {
    linesAdded: 0,
    linesRemoved: 1,
    operation: 'delete',
  }),
];

const groupedChanges: FileEditSummary[] = [
  makeEdit(`${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/stories/FilesEditedDesignWorkflow.stories.tsx`, {
    linesAdded: 184,
    linesRemoved: 0,
    operation: 'create',
  }),
  makeEdit(`${workspacePath}/docs/design-iteration-source-map.json`, {
    linesAdded: 58,
    linesRemoved: 2,
  }),
  makeEdit(`${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentTranscript/components/FileEditsSidebar.tsx`, {
    linesAdded: 4,
    linesRemoved: 4,
  }),
];

function installFilesEditedStoryApi() {
  if (typeof window === 'undefined') return;

  (window as any).electronAPI = {
    invoke: async (channel: string) => {
      if (channel === 'git:get-file-status') {
        return {
          success: true,
          status: fileStatusByRelativePath,
        };
      }
      return {
        unifiedDiff: [
          'diff --git a/docs/design-iteration-source-map.json b/docs/design-iteration-source-map.json',
          '+  "id": "files-edited-sidebar",',
          '+  "status": "storybook-mapped"',
        ].join('\n'),
        isBinary: false,
      };
    },
    on: () => () => {},
  };
}

const getDiff = async (filePath: string) => ({
  unifiedDiff: [
    `diff --git a/${filePath.replace(`${workspacePath}/`, '')} b/${filePath.replace(`${workspacePath}/`, '')}`,
    '+Mapped into the design iteration source packet.',
    '-Unmapped design review surface.',
  ].join('\n'),
  isBinary: false,
});

const meta = {
  title: 'Design Workflow/Files Edited/Sidebar Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'files-edited-sidebar',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: filesEditedSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '20:2',
        uploadedAssetNodeId: '15:2',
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
        '[data-testid="agent-elements-files-edited-sidebar"]',
        '[data-testid="files-edited-file-row"]',
        '[data-testid="files-edited-file-status"]',
        '[data-testid="files-edited-select-all"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-files-edited-lab/files-edited-state-matrix.png',
        'output/playwright/design-iteration-files-edited-lab/files-edited-reduced-motion.png',
        'output/playwright/design-iteration-files-edited-lab/files-edited-compact-loading-error.png',
        'output/playwright/design-iteration-files-edited-lab/files-edited-motion.webm',
      ],
      proofTargets: [
        'current changes',
        'pending review',
        'grouped directories',
        'deleted file',
        'long paths',
        'empty current-changes state',
        'loading git status refresh',
        'progress state',
        'error recovery',
        'blocked git refresh',
        'compact responsive sidebar width',
        'motion video',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function FilesEditedShell({
  children,
  label,
  scopeMotion,
}: {
  children: ReactNode;
  label: string;
  scopeMotion?: 'reduced';
}) {
  installFilesEditedStoryApi();

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-files-edited-lab-surface smarty-motion-scope"
        data-component="FilesEditedDesignWorkflow"
        data-motion={scopeMotion}
        data-testid="files-edited-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Files Edited Sidebar Slice</h1>
            <p>
              Production runtime Files Edited rows mapped to the Electron agent
              mode wrapper, source tracking docs, Figma packet, and proof
              artifacts.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function FilesEditedFrame({
  children,
  label,
  tone = 'neutral',
}: {
  children: ReactNode;
  label: string;
  tone?: 'neutral' | 'loading' | 'error';
}) {
  return (
    <article
      className="smarty-files-edited-review-frame"
      data-component="FilesEditedReviewFrame"
      data-status-tone={tone}
    >
      <div className="smarty-files-edited-review-label">{label}</div>
      <div className="smarty-files-edited-review-surface">{children}</div>
    </article>
  );
}

function FilesEditedStatusBridge({
  children,
  message,
  status,
}: {
  children: ReactNode;
  message: string;
  status: 'loading' | 'error' | 'recovered';
}) {
  return (
    <div
      className="smarty-files-edited-status-bridge"
      data-component="FilesEditedStatusBridge"
      data-status={status}
    >
      <div className="smarty-files-edited-status-row">
        <span>{status === 'loading' ? 'Git status refresh' : status === 'error' ? 'Git status blocked' : 'Recovered'}</span>
        <strong>{message}</strong>
      </div>
      {children}
    </div>
  );
}

function FilesEditedMatrix({ scopeMotion }: { scopeMotion?: 'reduced' }) {
  return (
    <div className="smarty-files-edited-grid" data-motion={scopeMotion}>
      <FilesEditedFrame label="Current changes">
        <FileEditsSidebar
          fileEdits={currentChanges}
          workspacePath={workspacePath}
          pendingReviewFiles={new Set([
            `${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css`,
            `${workspacePath}/docs/design-iteration-workflow-ledger.md`,
          ])}
          showCheckboxes
          selectedFiles={new Set([
            `${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css`,
          ])}
          onFileClick={() => {}}
          onSelectionChange={() => {}}
          onSelectAll={() => {}}
          onBulkSelectionChange={() => {}}
          onCopyPath={() => {}}
          onRevealInFinder={() => {}}
          onOpenInFiles={() => {}}
          externalEditorName="Cursor"
          onOpenInExternalEditor={() => {}}
          onGetDiff={getDiff}
          diffPeekWidth={520}
          diffPeekHeight={320}
          scopeMode="current-changes"
          totalSessionFilesCount={4}
          totalUncommittedCount={5}
        />
      </FilesEditedFrame>

      <FilesEditedFrame label="Grouped review">
        <FileEditsSidebar
          fileEdits={groupedChanges}
          workspacePath={workspacePath}
          pendingReviewFiles={new Set([
            `${workspacePath}/docs/design-iteration-source-map.json`,
          ])}
          groupByDirectory
          showCheckboxes
          selectedFiles={new Set()}
          onFileClick={() => {}}
          onSelectionChange={() => {}}
          onSelectAll={() => {}}
          onBulkSelectionChange={() => {}}
          onCopyPath={() => {}}
          onRevealInFinder={() => {}}
          onOpenInFiles={() => {}}
          onGetDiff={getDiff}
          scopeMode="session-files"
          totalSessionFilesCount={3}
          totalUncommittedCount={7}
          onShowAllUncommitted={() => {}}
        />
      </FilesEditedFrame>

      <FilesEditedFrame label="Empty current changes">
        <FileEditsSidebar
          fileEdits={[]}
          workspacePath={workspacePath}
          scopeMode="current-changes"
          totalSessionFilesCount={5}
          totalUncommittedCount={2}
          onShowSessionFiles={() => {}}
          onShowAllUncommitted={() => {}}
        />
      </FilesEditedFrame>
    </div>
  );
}

export const FilesEditedStateMatrix: Story = {
  render: () => (
    <FilesEditedShell label="state matrix">
      <FilesEditedMatrix />
    </FilesEditedShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <FilesEditedShell label="reduced" scopeMotion="reduced">
      <FilesEditedMatrix scopeMotion="reduced" />
    </FilesEditedShell>
  ),
};

export const CompactLoadingErrorState: Story = {
  render: () => (
    <FilesEditedShell label="compact + recovery">
      <div className="smarty-files-edited-stress-grid">
        <FilesEditedFrame label="Compact sidebar" tone="loading">
          <div className="smarty-files-edited-compact-frame">
            <FilesEditedStatusBridge
              message="Refreshing file status while preserving current selections."
              status="loading"
            >
              <FileEditsSidebar
                fileEdits={currentChanges}
                workspacePath={workspacePath}
                pendingReviewFiles={new Set([
                  `${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css`,
                  `${workspacePath}/docs/design-iteration-workflow-ledger.md`,
                ])}
                showCheckboxes
                selectedFiles={new Set([
                  `${workspacePath}/forks/nimbalyst/packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css`,
                ])}
                onFileClick={() => {}}
                onSelectionChange={() => {}}
                onSelectAll={() => {}}
                onBulkSelectionChange={() => {}}
                onCopyPath={() => {}}
                onRevealInFinder={() => {}}
                onOpenInFiles={() => {}}
                externalEditorName="Cursor"
                onOpenInExternalEditor={() => {}}
                onGetDiff={getDiff}
                diffPeekWidth={420}
                diffPeekHeight={280}
                scopeMode="current-changes"
                totalSessionFilesCount={4}
                totalUncommittedCount={5}
              />
            </FilesEditedStatusBridge>
          </div>
        </FilesEditedFrame>

        <FilesEditedFrame label="Recovery state" tone="error">
          <FilesEditedStatusBridge
            message="File rows stay reviewable when git status refresh is blocked."
            status="error"
          >
            <FileEditsSidebar
              fileEdits={groupedChanges}
              workspacePath={workspacePath}
              pendingReviewFiles={new Set([
                `${workspacePath}/docs/design-iteration-source-map.json`,
              ])}
              groupByDirectory
              showCheckboxes
              selectedFiles={new Set()}
              onFileClick={() => {}}
              onSelectionChange={() => {}}
              onSelectAll={() => {}}
              onBulkSelectionChange={() => {}}
              onCopyPath={() => {}}
              onRevealInFinder={() => {}}
              onOpenInFiles={() => {}}
              onGetDiff={getDiff}
              scopeMode="session-files"
              totalSessionFilesCount={3}
              totalUncommittedCount={7}
              onShowAllUncommitted={() => {}}
            />
          </FilesEditedStatusBridge>
        </FilesEditedFrame>
      </div>
    </FilesEditedShell>
  ),
};
