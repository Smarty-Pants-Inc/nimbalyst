import { useMemo, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { ProjectRail } from '../components/ProjectRail';
import { WorkspaceSidebar } from '../components/WorkspaceSidebar';
import { TabsProvider } from '../contexts/TabsContext';
import {
  expandedDirsAtom,
  fileTreeItemsAtom,
  fileTreeLoadedAtom,
  flatTreeActiveFileAtom,
  gitStatusMapAtom,
  rawFileTreeAtom,
  type FileGitStatus,
  type RendererFileTreeItem,
} from '../store';
import {
  activeWorkspacePathAtom,
  multiProjectModeAtom,
  openProjectsAtom,
  type OpenProject,
} from '../store/atoms/openProjects';
import { aiProviderSettingsAtom } from '../store/atoms/appSettings';
import { globalSessionActivityAtom } from '../store/atoms/sessionActivity';

const workspacePath = '/workspace/smarty-code/design-iteration';
const syncPath = '/workspace/smarty-sync';
const agentElementsLabPath = '/workspace/templates/agent-elements-lab';
const reviewPacketsPath = '/workspace/review-packets';
const smartyCliPath = '/workspace/smarty-cli';
const docsSitePath = '/workspace/docs-site';
const mobileShellPath = '/workspace/mobile-shell';
const designTokensPath = '/workspace/design-tokens';
const docsPath = `${workspacePath}/docs`;
const electronPath = `${workspacePath}/forks/nimbalyst/packages/electron`;
const runtimePath = `${workspacePath}/forks/nimbalyst/packages/runtime`;
const currentFilePath = `${workspacePath}/docs/design-iteration-source-map.json`;
const longWorkspacePath = `${workspacePath}/forks/nimbalyst/packages/electron/src/renderer/components/workspace-navigation-overflow-review-with-a-very-long-segment`;
const longFilePath = `${longWorkspacePath}/design-iteration-workspace-navigation-overflow-proof-with-a-long-generated-agent-file-name-and-review-packet-reference.tsx`;

const workspaceNavigationSourceFiles = [
  'packages/electron/src/renderer/stories/WorkspaceNavigationDesignWorkflow.stories.tsx',
  'packages/electron/src/renderer/components/ProjectRail.tsx',
  'packages/electron/src/renderer/components/ProjectRail.css',
  'packages/electron/src/renderer/components/WorkspaceSidebar.tsx',
  'packages/electron/src/renderer/components/WorkspaceSummaryHeader.tsx',
  'packages/electron/src/renderer/components/FlatFileTree.tsx',
  'packages/electron/src/renderer/components/FileTreeRow.tsx',
  'packages/electron/src/renderer/components/FileTreeFilterMenu.tsx',
  'packages/electron/src/renderer/components/__tests__/ProjectRail.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/__tests__/WorkspaceSidebar.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/__tests__/FileTreeRow.agent-elements.test.tsx',
  'forks/nimbalyst/docs/UI_PATTERNS.md',
  'forks/nimbalyst/docs/REACT_DOM_MARKERS.md',
  'docs/design-iteration-source-map.json',
];

type WorkspaceStateFixture = {
  fileTreeFilter?: 'all' | 'ai-written';
  showFileIcons?: boolean;
  showGitStatus?: boolean;
  enableAutoScroll?: boolean;
};

type NavigationVariant = {
  id: string;
  label: string;
  workspaceName: string;
  workspacePath: string;
  currentFilePath: string | null;
  fileTree: RendererFileTreeItem[];
  fileTreeLoaded: boolean;
  expandedDirs: string[];
  gitStatuses: Record<string, 'modified' | 'staged' | 'untracked'>;
  workspaceState: WorkspaceStateFixture;
  openProjects: OpenProject[];
  activeWorkspacePath: string;
  sessionId?: string;
  sessionWrittenFiles?: string[];
  activity: Record<string, { streaming: string[]; unread: string[] }>;
  density?: 'compact';
};

function file(name: string, path: string): RendererFileTreeItem {
  return { name, path, type: 'file' };
}

function dir(name: string, path: string, children: RendererFileTreeItem[]): RendererFileTreeItem {
  return { name, path, type: 'directory', children };
}

const workspaceTree: RendererFileTreeItem[] = [
  dir('docs', docsPath, [
    file('daily-driver-milestone-1.md', `${docsPath}/daily-driver-milestone-1.md`),
    file('design-iteration-source-map.json', `${docsPath}/design-iteration-source-map.json`),
    file('design-iteration-workflow-ledger.md', `${docsPath}/design-iteration-workflow-ledger.md`),
    file('smarty-sync-server-plan.md', `${docsPath}/smarty-sync-server-plan.md`),
  ]),
  dir('forks', `${workspacePath}/forks`, [
    dir('nimbalyst', `${workspacePath}/forks/nimbalyst`, [
      dir('packages', `${workspacePath}/forks/nimbalyst/packages`, [
        dir('electron', electronPath, [
          dir('src', `${electronPath}/src`, [
            file('WorkspaceSidebar.tsx', `${electronPath}/src/renderer/components/WorkspaceSidebar.tsx`),
            file('ProjectRail.tsx', `${electronPath}/src/renderer/components/ProjectRail.tsx`),
          ]),
          file('package.json', `${electronPath}/package.json`),
        ]),
        dir('runtime', runtimePath, [
          file('AgentElementsPrimitives.css', `${runtimePath}/src/ui/AgentElements/AgentElementsPrimitives.css`),
        ]),
      ]),
    ]),
  ]),
  dir('scripts', `${workspacePath}/scripts`, [
    file('design-review-bundle.cjs', `${workspacePath}/scripts/design-review-bundle.cjs`),
    file('design-workflow-start.cjs', `${workspacePath}/scripts/design-workflow-start.cjs`),
  ]),
  dir('nimbalyst-local', `${workspacePath}/nimbalyst-local`, [
    file('design-session-notes.md', `${workspacePath}/nimbalyst-local/design-session-notes.md`),
  ]),
];

const commonOpenProjects: OpenProject[] = [
  { path: workspacePath, name: 'Smarty Code', openedAt: 1779870000000 },
  { path: syncPath, name: 'Smarty Sync', openedAt: 1779870100000 },
  { path: agentElementsLabPath, name: 'Agent Elements Lab', openedAt: 1779870200000 },
];

const railAtCapProjects: OpenProject[] = [
  ...commonOpenProjects,
  { path: mobileShellPath, name: 'Mobile Shell', openedAt: 1779870300000 },
  { path: docsSitePath, name: 'Docs Site', openedAt: 1779870400000 },
  { path: smartyCliPath, name: 'Smarty CLI', openedAt: 1779870500000 },
  { path: designTokensPath, name: 'Design Tokens', openedAt: 1779870600000 },
  { path: reviewPacketsPath, name: 'Review Packets', openedAt: 1779870700000 },
];

const variants: NavigationVariant[] = [
  {
    id: 'daily-driver',
    label: 'Daily driver navigation',
    workspaceName: 'Smarty Code',
    workspacePath,
    currentFilePath,
    fileTree: workspaceTree,
    fileTreeLoaded: true,
    expandedDirs: [
      docsPath,
      `${workspacePath}/forks`,
      `${workspacePath}/forks/nimbalyst`,
      `${workspacePath}/forks/nimbalyst/packages`,
      electronPath,
      `${electronPath}/src`,
      `${workspacePath}/scripts`,
    ],
    gitStatuses: {
      [`${docsPath}/design-iteration-source-map.json`]: 'modified',
      [`${electronPath}/src/renderer/components/WorkspaceSidebar.tsx`]: 'modified',
      [`${workspacePath}/scripts/design-review-bundle.cjs`]: 'untracked',
    },
    workspaceState: {
      fileTreeFilter: 'all',
      showFileIcons: true,
      showGitStatus: true,
      enableAutoScroll: false,
    },
    openProjects: commonOpenProjects,
    activeWorkspacePath: workspacePath,
    sessionId: 'design-nav-session',
    sessionWrittenFiles: [
      `${docsPath}/design-iteration-source-map.json`,
      `${workspacePath}/scripts/design-review-bundle.cjs`,
    ],
    activity: {
      [syncPath]: { streaming: ['sync-session-1'], unread: ['sync-session-2'] },
      [agentElementsLabPath]: { streaming: [], unread: ['lab-session-1', 'lab-session-2'] },
    },
  },
  {
    id: 'agent-written-filter',
    label: 'Agent-written file filter',
    workspaceName: 'Smarty Code',
    workspacePath,
    currentFilePath,
    fileTree: workspaceTree,
    fileTreeLoaded: true,
    expandedDirs: [docsPath, `${workspacePath}/scripts`],
    gitStatuses: {
      [`${docsPath}/design-iteration-source-map.json`]: 'modified',
      [`${workspacePath}/scripts/design-workflow-start.cjs`]: 'staged',
    },
    workspaceState: {
      fileTreeFilter: 'ai-written',
      showFileIcons: true,
      showGitStatus: true,
      enableAutoScroll: false,
    },
    openProjects: commonOpenProjects,
    activeWorkspacePath: workspacePath,
    sessionId: 'design-nav-session',
    sessionWrittenFiles: [
      `${docsPath}/design-iteration-source-map.json`,
      `${workspacePath}/scripts/design-workflow-start.cjs`,
    ],
    activity: {
      [workspacePath]: { streaming: ['design-nav-session'], unread: [] },
      [syncPath]: { streaming: [], unread: ['sync-session-2'] },
    },
  },
  {
    id: 'rail-cap-loading',
    label: 'Rail at cap and loading tree',
    workspaceName: 'Review Packets',
    workspacePath: reviewPacketsPath,
    currentFilePath: null,
    fileTree: [],
    fileTreeLoaded: false,
    expandedDirs: [],
    gitStatuses: {},
    workspaceState: {
      fileTreeFilter: 'all',
      showFileIcons: true,
      showGitStatus: true,
      enableAutoScroll: false,
    },
    openProjects: railAtCapProjects,
    activeWorkspacePath: reviewPacketsPath,
    activity: {
      [workspacePath]: { streaming: ['design-main'], unread: ['design-unread'] },
      [syncPath]: { streaming: ['sync-session-1'], unread: [] },
    },
    density: 'compact',
  },
];

const emptyNavigationVariant: NavigationVariant = {
  id: 'empty-error-recovery',
  label: 'Empty workspace and recovery',
  workspaceName: 'Empty Design Packet',
  workspacePath: `${workspacePath}/empty-design-packet`,
  currentFilePath: null,
  fileTree: [],
  fileTreeLoaded: true,
  expandedDirs: [],
  gitStatuses: {},
  workspaceState: {
    fileTreeFilter: 'ai-written',
    showFileIcons: true,
    showGitStatus: true,
    enableAutoScroll: false,
  },
  openProjects: [
    { path: `${workspacePath}/empty-design-packet`, name: 'Empty Design Packet', openedAt: 1779870800000 },
    { path: workspacePath, name: 'Smarty Code', openedAt: 1779870000000 },
  ],
  activeWorkspacePath: `${workspacePath}/empty-design-packet`,
  sessionId: 'design-nav-empty-session',
  sessionWrittenFiles: [],
  activity: {
    [workspacePath]: { streaming: [], unread: ['design-main'] },
  },
  density: 'compact',
};

const overflowNavigationVariant: NavigationVariant = {
  id: 'long-overflow',
  label: 'Long path overflow stress',
  workspaceName: 'Workspace Navigation Overflow Review With Long Project Name',
  workspacePath: longWorkspacePath,
  currentFilePath: longFilePath,
  fileTree: [
    dir('workspace-navigation-overflow-review-with-a-very-long-segment', longWorkspacePath, [
      file('design-iteration-workspace-navigation-overflow-proof-with-a-long-generated-agent-file-name-and-review-packet-reference.tsx', longFilePath),
      file('coverage-matrix-with-long-filter-url-and-agent-handoff.json', `${longWorkspacePath}/coverage-matrix-with-long-filter-url-and-agent-handoff.json`),
    ]),
  ],
  fileTreeLoaded: true,
  expandedDirs: [longWorkspacePath],
  gitStatuses: {
    [longFilePath]: 'modified',
    [`${longWorkspacePath}/coverage-matrix-with-long-filter-url-and-agent-handoff.json`]: 'untracked',
  },
  workspaceState: {
    fileTreeFilter: 'all',
    showFileIcons: true,
    showGitStatus: true,
    enableAutoScroll: false,
  },
  openProjects: [
    { path: longWorkspacePath, name: 'Workspace Navigation Overflow Review With Long Project Name', openedAt: 1779870900000 },
    ...commonOpenProjects,
  ],
  activeWorkspacePath: longWorkspacePath,
  sessionId: 'design-nav-overflow-session',
  sessionWrittenFiles: [longFilePath],
  activity: {
    [workspacePath]: { streaming: ['design-main'], unread: [] },
  },
  density: 'compact',
};

const allVariants = [...variants, emptyNavigationVariant, overflowNavigationVariant];

const fixtureByWorkspace = new Map(allVariants.map((variant) => [variant.workspacePath, variant]));
const fixtureBySession = new Map(
  allVariants
    .filter((variant) => variant.sessionId)
    .map((variant) => [variant.sessionId, variant])
);

function gitStatusMapFor(variant: NavigationVariant): Map<string, FileGitStatus> {
  const statusMap = new Map<string, FileGitStatus>();
  for (const [filePath, status] of Object.entries(variant.gitStatuses)) {
    statusMap.set(filePath, {
      index: status === 'staged' ? 'A' : ' ',
      workingTree: status === 'modified' ? 'M' : status === 'untracked' ? '?' : ' ',
    });
  }
  return statusMap;
}

function gitStatusResponseFor(variant: NavigationVariant) {
  return Object.fromEntries(
    Object.entries(variant.gitStatuses).map(([path, status]) => [path, { status }])
  );
}

function installWorkspaceNavigationStoryApi() {
  if (typeof window === 'undefined') return;

  const storyWindow = window as typeof window & {
    electronAPI?: Record<string, any>;
  };

  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  storyWindow.electronAPI = {
    ...storyWindow.electronAPI,
    on: () => () => {},
    off: () => {},
    send: () => {},
    invoke: async (channel: string, ...args: any[]) => {
      const workspaceArg = typeof args[0] === 'string' ? args[0] : args[0]?.workspacePath;
      const variant = fixtureByWorkspace.get(workspaceArg) ?? variants[0];

      switch (channel) {
        case 'workspace:get-state':
          return variant.workspaceState;
        case 'workspace:update-state':
        case 'workspace-folder-expanded':
        case 'workspace-folder-collapsed':
        case 'workspace:register-additional':
        case 'workspace:unregister-additional':
        case 'workspace:close-rail-window':
        case 'workspace-manager:open-workspace':
        case 'show-in-finder':
          return { success: true };
        case 'git:status':
          return {
            branch: 'design-iteration',
            ahead: 2,
            behind: 0,
            hasUncommitted: Object.keys(variant.gitStatuses).length > 0,
          };
        case 'git:is-repo':
        case 'git:is-worktree':
          return { success: true, isRepo: true, isWorktree: true };
        case 'git:get-all-file-statuses':
          return { success: true, statuses: gitStatusResponseFor(variant) };
        case 'git:get-uncommitted-files':
        case 'git:get-worktree-modified-files':
          return { success: true, files: Object.keys(variant.gitStatuses) };
        case 'session-files:get-by-session': {
          const sessionVariant = fixtureBySession.get(args[0]) ?? variants[0];
          const kind = args[1];
          return {
            success: true,
            files: kind === 'edited'
              ? (sessionVariant.sessionWrittenFiles ?? []).map((filePath) => ({ filePath }))
              : [],
          };
        }
        case 'settings:get-recent-projects':
          return [
            { path: smartyCliPath, name: 'Smarty CLI' },
            { path: designTokensPath, name: 'Design Tokens' },
          ];
        default:
          return { success: true };
      }
    },
    git: {
      onStatusChanged: () => () => {},
    },
    refreshFolderContents: async () => [],
    renameFile: async () => ({ success: true }),
    deleteFile: async () => ({ success: true }),
    createFile: async () => ({ success: true }),
    createFolder: async () => ({ success: true }),
    copyFile: async () => ({ success: true }),
    moveFile: async () => ({ success: true }),
    getPathForFile: (file: File) => file.name,
  };
}

function createNavigationStore(variant: NavigationVariant) {
  const jotaiStore = createStore();

  jotaiStore.set(multiProjectModeAtom, true);
  jotaiStore.set(openProjectsAtom, variant.openProjects);
  jotaiStore.set(activeWorkspacePathAtom, variant.activeWorkspacePath);
  jotaiStore.set(rawFileTreeAtom, variant.fileTree);
  jotaiStore.set(fileTreeLoadedAtom, variant.fileTreeLoaded);
  jotaiStore.set(fileTreeItemsAtom, variant.fileTree);
  jotaiStore.set(flatTreeActiveFileAtom, variant.currentFilePath);
  jotaiStore.set(expandedDirsAtom, new Set(variant.expandedDirs));
  jotaiStore.set(gitStatusMapAtom, gitStatusMapFor(variant));
  jotaiStore.set(
    globalSessionActivityAtom,
    new Map(
      Object.entries(variant.activity).map(([path, activity]) => [
        path,
        {
          streaming: new Set(activity.streaming),
          unread: new Set(activity.unread),
        },
      ])
    )
  );
  jotaiStore.set(aiProviderSettingsAtom, {
    apiKeys: {},
    availableModels: {},
    providers: {
      'smarty-server': {
        enabled: true,
        baseUrl: 'http://127.0.0.1:8788',
        defaultModel: 'local-deepagent',
        testStatus: 'success',
        runtimeHealth: {
          cliProxy: { reachable: true },
          modelBackend: { selectedModel: 'local-deepagent' },
          langSmithTracing: { enabled: false },
          localMode: { localOnly: true },
        },
      },
    },
  } as any);

  return jotaiStore;
}

function NavigationFrame({ variant }: { variant: NavigationVariant }) {
  installWorkspaceNavigationStoryApi();
  const jotaiStore = useMemo(() => createNavigationStore(variant), [variant]);

  return (
    <JotaiProvider store={jotaiStore}>
      <TabsProvider workspacePath={variant.workspacePath} disablePersistence>
        <article
          className="smarty-workspace-navigation-frame"
          data-component="WorkspaceNavigationReviewFrame"
          data-variant={variant.id}
        >
          <div className="smarty-workspace-navigation-frame-label">
            <span>{variant.label}</span>
            <strong>{variant.fileTreeLoaded ? `${variant.openProjects.length} projects` : 'loading'}</strong>
          </div>
          <div
            className="smarty-workspace-navigation-app-shell"
            data-density={variant.density ?? 'comfortable'}
            data-testid={`workspace-navigation-${variant.id}`}
          >
            <ProjectRail />
            <div className="smarty-workspace-navigation-sidebar-slot">
              <WorkspaceSidebar
                workspaceName={variant.workspaceName}
                workspacePath={variant.workspacePath}
                currentFilePath={variant.currentFilePath}
                currentView="files"
                currentAISessionId={variant.sessionId}
                onCloseWorkspace={() => {}}
                onFileSelect={() => {}}
                onOpenQuickSearch={() => {}}
                onOpenPlansTable={() => {}}
                onNewPlan={() => {}}
                onSelectedFolderChange={() => {}}
                onViewWorkspaceHistory={() => {}}
              />
            </div>
          </div>
        </article>
      </TabsProvider>
    </JotaiProvider>
  );
}

function WorkspaceNavigationRecoveryBridge() {
  return (
    <article
      className="smarty-workspace-navigation-status-bridge"
      data-component="WorkspaceNavigationRecoveryBridge"
      data-status="error"
      data-testid="workspace-navigation-error-recovery"
    >
      <strong>Recovery state</strong>
      <span>
        File tree refresh failed for a workspace handoff. Keep the rail,
        current workspace, and retry path visible without losing source
        context.
      </span>
      <code>{longFilePath}</code>
    </article>
  );
}

function WorkspaceNavigationMotionBridge() {
  return (
    <article
      className="smarty-workspace-navigation-status-bridge"
      data-component="WorkspaceNavigationMotionBridge"
      data-status="loading"
      data-testid="workspace-navigation-motion-trace"
    >
      <span className="smarty-workspace-navigation-progress-dot" />
      <div>
        <strong>Navigation motion trace</strong>
        <span>
          Slow-motion proof path covers rail activity badges, loading tree
          state, and workspace focus changes.
        </span>
      </div>
    </article>
  );
}

function NavigationShell({
  children,
  layout,
  label,
  motion,
}: {
  children: ReactNode;
  layout?: 'compact';
  label: string;
  motion?: 'reduced' | 'slow';
}) {
  installWorkspaceNavigationStoryApi();

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-workspace-navigation-lab-surface smarty-motion-scope"
        data-component="WorkspaceNavigationDesignWorkflow"
        data-layout={layout}
        data-motion={motion}
        data-testid="workspace-navigation-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Workspace Navigation Slice</h1>
            <p>
              Production project rail, workspace summary, file tree, filters,
              git status, loading, and cross-project agent activity states.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

const meta = {
  title: 'Design Workflow/Workspace Navigation/Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'workspace-navigation',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: workspaceNavigationSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '87:2',
        uploadedAssetNodeId: '85:2',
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
        '[data-testid="project-rail"]',
        '[data-testid="project-rail-item"]',
        '[data-testid="project-rail-add"]',
        '[data-testid="agent-elements-workspace-sidebar"]',
        '[data-testid="workspace-summary-header"]',
        '[data-testid="workspace-execution-context"]',
        '[data-testid="agent-elements-workspace-sidebar-tree"]',
        '[data-testid="agent-elements-file-tree-name"]',
        '[data-testid="agent-elements-file-tree-status"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-workspace-navigation/workspace-navigation-state-matrix.png',
        'output/playwright/design-iteration-workspace-navigation/workspace-navigation-reduced-motion.png',
        'output/playwright/design-iteration-workspace-navigation/workspace-navigation-empty-error-overflow.png',
        'output/playwright/design-iteration-workspace-navigation/workspace-navigation-motion-trace.webm',
        'output/figma-roundtrip/workspace-navigation-packet-surface.png',
      ],
      proofTargets: [
        'multi-project rail with activity badges',
        'workspace summary runtime context',
        'file tree current-file and git-status states',
        'agent-written file filter',
        'loading tree and rail-at-cap state',
        'empty no-results workspace navigation state',
        'error recovery retry path',
        'long overflow path stress',
        'motion video trace',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WorkspaceNavigationStateMatrix: Story = {
  render: () => (
    <NavigationShell label="state matrix">
      <div className="smarty-workspace-navigation-grid">
        {variants.map((variant) => (
          <NavigationFrame key={variant.id} variant={variant} />
        ))}
      </div>
    </NavigationShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <NavigationShell label="reduced motion" motion="reduced">
      <div className="smarty-workspace-navigation-grid smarty-workspace-navigation-grid-single">
        <NavigationFrame variant={variants[0]} />
      </div>
    </NavigationShell>
  ),
};

export const EmptyErrorOverflowReview: Story = {
  render: () => (
    <NavigationShell label="empty error recovery overflow" layout="compact" motion="reduced">
      <div className="smarty-workspace-navigation-grid smarty-workspace-navigation-grid-single">
        <NavigationFrame variant={emptyNavigationVariant} />
        <NavigationFrame variant={overflowNavigationVariant} />
        <WorkspaceNavigationRecoveryBridge />
      </div>
    </NavigationShell>
  ),
};

export const MotionTraceReview: Story = {
  render: () => (
    <NavigationShell label="motion trace" motion="slow">
      <div className="smarty-workspace-navigation-grid smarty-workspace-navigation-grid-single">
        <NavigationFrame variant={variants[2]} />
        <WorkspaceNavigationMotionBridge />
      </div>
    </NavigationShell>
  ),
};
