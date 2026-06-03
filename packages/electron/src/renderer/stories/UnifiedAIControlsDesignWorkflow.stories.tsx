import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Provider, createStore } from 'jotai';
import { ModelSelector } from '../components/UnifiedAI/ModelSelector';
import { PendingVoiceCommand } from '../components/UnifiedAI/PendingVoiceCommand';
import { PromptQueueList, type QueuedPrompt } from '../components/UnifiedAI/PromptQueueList';
import { SlashCommandSuggestions } from '../components/UnifiedAI/SlashCommandSuggestions';
import { TodoList, type Todo } from '../components/UnifiedAI/TodoList';
import {
  pendingVoiceCommandAtom,
  type PendingVoiceCommand as PendingVoiceCommandState,
} from '../store/atoms/voiceModeState';

const unifiedAIControlsSourceFiles = [
  'packages/electron/src/renderer/components/UnifiedAI/ModelSelector.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/SlashCommandSuggestions.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/PromptQueueList.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/PendingVoiceCommand.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/TodoList.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/__tests__/ModelSelector.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/__tests__/SlashCommandSuggestions.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/__tests__/PromptQueueList.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/__tests__/PendingVoiceCommand.agent-elements.test.tsx',
  'packages/electron/src/renderer/components/UnifiedAI/__tests__/TodoList.agent-elements.test.tsx',
  'packages/electron/.storybook/preview.css',
  'forks/nimbalyst/DESIGN.md',
  'forks/nimbalyst/docs/REACT_DOM_MARKERS.md',
];

const workspacePath = 'workspaces/smarty-code/design-iteration';
const sessionId = 'session-design-controls';

const groupedModels = {
  'claude-code': [
    { id: 'claude-code:sonnet', name: 'Claude Agent · Sonnet 4.6', provider: 'claude-code' },
  ],
  'openai-codex': [
    { id: 'openai-codex:gpt-5-codex', name: 'GPT-5 Codex', provider: 'openai-codex' },
  ],
  'smarty-server': [
    { id: 'smarty-server:local-deepagent', name: 'Local DeepAgent', provider: 'smarty-server' },
  ],
  openai: [
    { id: 'openai:gpt-5.1', name: 'GPT-5.1', provider: 'openai' },
  ],
};

const longGroupedModels = {
  ...groupedModels,
  'openai-codex': [
    {
      id: 'openai-codex:gpt-5-codex-design-iteration-ultra-long-context',
      name: 'GPT-5 Codex design-iteration verification runner with unusually long provider label',
      provider: 'openai-codex',
    },
  ],
  lmstudio: [
    {
      id: 'lmstudio:local-design-review-model-with-long-path',
      name: 'Local LM Studio model at ./models/design-review/local-long-context',
      provider: 'lmstudio',
    },
  ],
};

const queuedPrompts: QueuedPrompt[] = [
  {
    id: 'queue-design-1',
    prompt: 'Compare the current composer state to the Figma packet and call out spacing drift.',
    timestamp: 1779870100000,
    attachments: [
      { id: 'artifact-1', filename: 'composer-state-matrix.png', type: 'image' },
      { id: 'artifact-2', filename: 'design-iteration-source-map.json', type: 'document' },
    ],
  },
  {
    id: 'queue-design-2',
    prompt: 'Generate the next review packet.\n\nInclude source files, selectors, proof paths, and open gates.',
    timestamp: 1779870160000,
  },
];

const longQueuedPrompts: QueuedPrompt[] = [
  {
    id: 'queue-design-overflow',
    prompt:
      'Verify the unified controls can wrap a very long design-review instruction without clipping: compare storybook-static/index.html?path=/story/design-workflow-unified-ai-controls-slice--compact-overflow-empty-recovery against output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-compact-empty-recovery.png and preserve every selector in docs/design-iteration-source-map.json.',
    timestamp: 1779871100000,
    attachments: [
      {
        id: 'artifact-long-path',
        filename:
          'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-compact-empty-recovery-with-long-file-name-and-source-map-proof.png',
        type: 'image',
      },
      {
        id: 'artifact-long-doc',
        filename:
          'docs/design-iteration-source-map-with-unified-ai-controls-overflow-proof.json',
        type: 'document',
      },
    ],
  },
];

const todos: Todo[] = [
  {
    activeForm: 'Capturing reduced-motion proof',
    content: 'Capture reduced-motion proof',
    status: 'completed',
  },
  {
    activeForm: 'Refreshing the source-map manifest',
    content: 'Refresh source-map manifest',
    status: 'in_progress',
  },
  {
    activeForm: 'Record design decision',
    content: 'Record design decision',
    status: 'pending',
  },
];

const emptyCommands: Array<{
  extensionId: string;
  extensionName: string;
  pluginName: string;
  pluginNamespace: string;
  commandName: string;
  description: string;
}> = [];

const defaultCommands = [
  {
    commandName: 'review',
    description: 'Open the design review packet for the selected surface.',
    extensionId: 'design-workflow',
    extensionName: 'Design Workflow',
    pluginName: 'Design Workflow',
    pluginNamespace: 'design',
  },
];

function delayed<T>(value: T, delayMs = 0): Promise<T> {
  if (delayMs <= 0) {
    return Promise.resolve(value);
  }
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(value), delayMs);
  });
}

function installUnifiedAIStoryApi({
  commands = defaultCommands,
  commandDelayMs = 0,
  modelDelayMs = 0,
  models = groupedModels,
}: {
  commands?: typeof defaultCommands;
  commandDelayMs?: number;
  modelDelayMs?: number;
  models?: typeof groupedModels;
} = {}) {
  if (typeof window === 'undefined') return;

  const storyWindow = window as unknown as {
    electronAPI?: {
      aiGetModels?: () => Promise<{ success: boolean; grouped: typeof groupedModels }>;
      extensions?: {
        getClaudePluginCommands: () => Promise<Array<{
          extensionId: string;
          extensionName: string;
          pluginName: string;
          pluginNamespace: string;
          commandName: string;
          description: string;
        }>>;
      };
    };
  };

  storyWindow.electronAPI = {
    ...storyWindow.electronAPI,
    aiGetModels: async () => delayed({
      grouped: groupedModels,
      success: true,
    }, modelDelayMs).then((response) => ({
      ...response,
      grouped: models,
    })),
    extensions: {
      getClaudePluginCommands: async () => delayed(commands, commandDelayMs),
    },
  };
}

const meta = {
  title: 'Design Workflow/Unified AI/Controls Slice',
  parameters: {
    designWorkflow: {
      sourceMapId: 'unified-ai-controls',
      sourceMapManifest: 'docs/design-iteration-source-map.json',
      sourceFiles: unifiedAIControlsSourceFiles,
      figmaFile: 'https://www.figma.com/design/Fl3gQ2fFooeBXpRoGLQh20',
      figmaNodes: {
        packetSurfaceNodeId: '83:2',
        uploadedAssetNodeId: '76:2',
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
        '[data-testid="agent-elements-model-selector"]',
        '[data-testid="agent-elements-model-selector-menu"]',
        '[data-testid="agent-elements-slash-command-suggestions"]',
        '[data-testid="agent-elements-prompt-queue"]',
        '[data-testid="agent-elements-pending-voice-command"]',
        '[data-testid="agent-elements-floating-todo-list"]',
      ],
      motionTokens: [
        '--an-motion-duration-fast',
        '--an-motion-duration-entry',
        '--an-motion-duration-pulse',
        '--an-motion-ease-out',
      ],
      proofArtifacts: [
        'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-state-matrix.png',
        'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-reduced-motion.png',
        'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-compact-empty-recovery.png',
        'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-loading-progress.png',
        'output/playwright/design-iteration-unified-ai-controls/unified-ai-controls-motion.webm',
        'output/figma-roundtrip/unified-ai-controls-packet-surface.png',
      ],
      proofTargets: [
        'model selector open menu',
        'slash command suggestions',
        'prompt queue actions',
        'pending voice command edit pause',
        'floating todo context',
        'compact narrow mobile viewport stress',
        'empty no-results controls',
        'blocked provider-switch recovery',
        'loading progress state',
        'long overflow wrap path stress',
        'motion video trace',
        'reduced motion',
      ],
    },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

function ControlsShell({
  children,
  layout,
  label,
  storyApi,
  scopeMotion,
}: {
  children: ReactNode;
  layout?: 'compact';
  label: string;
  storyApi?: Parameters<typeof installUnifiedAIStoryApi>[0];
  scopeMotion?: 'reduced' | 'slow';
}) {
  installUnifiedAIStoryApi(storyApi);

  return (
    <main className="smarty-storybook-canvas">
      <section
        className="smarty-storybook-surface smarty-unified-ai-controls-lab-surface smarty-motion-scope"
        data-component="UnifiedAIControlsDesignWorkflow"
        data-layout={layout}
        data-motion={scopeMotion}
        data-testid="unified-ai-controls-design-workflow"
      >
        <header className="smarty-storybook-meta">
          <div>
            <h1>Unified AI Controls Slice</h1>
            <p>
              Production model, command, queue, voice, and todo controls mapped
              to Agent Elements selectors, motion tokens, and review proof.
            </p>
          </div>
          <span className="smarty-storybook-state-label">{label}</span>
        </header>
        {children}
      </section>
    </main>
  );
}

function ReviewFrame({
  children,
  label,
  reservePopoverSpace,
  span,
}: {
  children: ReactNode;
  label: string;
  reservePopoverSpace?: boolean;
  span?: boolean;
}) {
  return (
    <article
      className="smarty-unified-ai-controls-frame"
      data-component="UnifiedAIControlsReviewFrame"
      data-popover-space={reservePopoverSpace}
      data-span={span}
    >
      <div className="smarty-unified-ai-controls-label">{label}</div>
      <div className="smarty-unified-ai-controls-body">{children}</div>
    </article>
  );
}

function AutoOpenModelSelector({
  currentProvider = 'claude-code',
  currentModel = 'claude-code:sonnet',
  openOnMount = true,
  sessionHasMessages = false,
}: {
  currentProvider?: string;
  currentModel?: string;
  openOnMount?: boolean;
  sessionHasMessages?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openOnMount) return undefined;
    const timeoutId = window.setTimeout(() => {
      rootRef.current?.querySelector<HTMLButtonElement>('[data-testid="model-picker"]')?.click();
    }, 60);
    return () => window.clearTimeout(timeoutId);
  }, [openOnMount]);

  return (
    <div ref={rootRef}>
      <ModelSelector
        currentModel={currentModel}
        currentProvider={currentProvider}
        onModelChange={() => {}}
        sessionHasMessages={sessionHasMessages}
      />
    </div>
  );
}

function VoiceCommandFrame({
  longPrompt,
  scopeMotion,
}: {
  longPrompt?: boolean;
  scopeMotion?: 'reduced' | 'slow';
}) {
  const store = useMemo(() => createStore(), []);
  const command = useMemo<PendingVoiceCommandState>(() => ({
    codingAgentPrompt: { prepend: 'Use design-review evidence.' },
    createdAt: Date.now(),
    delayMs: 120000,
    id: `voice-${scopeMotion ?? 'normal'}`,
    prompt: longPrompt
      ? 'Review the current design workflow dashboard, the coverage matrix, the proof comparison board, the motion review board, and this very long pending voice command text to verify wrapping inside the Unified AI control without clipping or horizontal document overflow.'
      : 'Review the current design workflow dashboard and summarize the next unresolved gate.',
    sessionId,
    workspacePath,
  }), [longPrompt, scopeMotion]);

  useEffect(() => {
    store.set(pendingVoiceCommandAtom, command);
    const rafId = requestAnimationFrame(() => {
      document.querySelector<HTMLTextAreaElement>('.pending-voice-command-input')?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, [command, store]);

  return (
    <Provider store={store}>
      <PendingVoiceCommand
        sessionId={sessionId}
        onSubmit={() => {}}
      />
    </Provider>
  );
}

function EmptyControlFallback({ label, selector }: { label: string; selector: string }) {
  return (
    <div
      className="smarty-unified-ai-controls-empty-fallback"
      data-selector={selector}
      data-testid="unified-ai-controls-empty-state"
    >
      <strong>{label}</strong>
      <code>{selector}</code>
    </div>
  );
}

function UnifiedAIControlsGrid({ scopeMotion }: { scopeMotion?: 'reduced' | 'slow' }) {
  return (
    <>
      <div className="smarty-unified-ai-controls-grid" data-motion={scopeMotion}>
        <ReviewFrame label="Model selector / unlocked" reservePopoverSpace>
          <AutoOpenModelSelector />
        </ReviewFrame>
        <ReviewFrame label="Model selector / provider lock">
          <AutoOpenModelSelector openOnMount={false} sessionHasMessages />
        </ReviewFrame>
        <ReviewFrame label="Slash command suggestions" span>
          <SlashCommandSuggestions
            hasMessages={false}
            onCommandSelect={() => {}}
            provider="claude-code"
            sessionId={sessionId}
            workspacePath={workspacePath}
          />
        </ReviewFrame>
        <ReviewFrame label="Queued prompts" span>
          <PromptQueueList
            onCancel={() => {}}
            onEdit={() => {}}
            onSendNow={() => {}}
            queue={queuedPrompts}
          />
        </ReviewFrame>
        <ReviewFrame label="Pending voice command" span>
          <VoiceCommandFrame scopeMotion={scopeMotion} />
        </ReviewFrame>
      </div>
      <TodoList sessionId={sessionId} todos={todos} />
    </>
  );
}

function CompactOverflowEmptyRecoveryGrid() {
  return (
    <>
      <div className="smarty-unified-ai-controls-grid" data-motion="reduced">
        <ReviewFrame label="Compact model selector / blocked recovery" reservePopoverSpace>
          <AutoOpenModelSelector
            currentModel="openai-codex:gpt-5-codex-design-iteration-ultra-long-context"
            currentProvider="openai-codex"
            sessionHasMessages
          />
        </ReviewFrame>
        <ReviewFrame label="Empty slash commands / no-results">
          <SlashCommandSuggestions
            hasMessages={false}
            onCommandSelect={() => {}}
            provider="claude-code"
            sessionId={sessionId}
            workspacePath={workspacePath}
          />
          <EmptyControlFallback
            label="No slash command suggestions available"
            selector="[data-testid='agent-elements-slash-command-suggestions']"
          />
        </ReviewFrame>
        <ReviewFrame label="Empty prompt queue" span>
          <PromptQueueList
            onCancel={() => {}}
            onEdit={() => {}}
            onSendNow={() => {}}
            queue={[]}
          />
          <EmptyControlFallback
            label="No queued prompts"
            selector="[data-testid='agent-elements-prompt-queue']"
          />
        </ReviewFrame>
        <ReviewFrame label="Long overflow wrap path stress" span>
          <PromptQueueList
            onCancel={() => {}}
            onEdit={() => {}}
            onSendNow={() => {}}
            queue={longQueuedPrompts}
          />
        </ReviewFrame>
        <ReviewFrame label="Long pending voice command" span>
          <VoiceCommandFrame longPrompt scopeMotion="reduced" />
        </ReviewFrame>
      </div>
      <TodoList sessionId={sessionId} todos={[]} />
      <EmptyControlFallback
        label="No floating todo items"
        selector="[data-testid='agent-elements-floating-todo-list']"
      />
    </>
  );
}

export const ControlsStateMatrix: Story = {
  render: () => (
    <ControlsShell label="state matrix">
      <UnifiedAIControlsGrid />
    </ControlsShell>
  ),
};

export const ReducedMotionSnapshot: Story = {
  render: () => (
    <ControlsShell label="reduced motion" scopeMotion="reduced">
      <UnifiedAIControlsGrid scopeMotion="reduced" />
    </ControlsShell>
  ),
};

export const CompactOverflowEmptyRecovery: Story = {
  render: () => (
    <ControlsShell
      label="compact empty recovery overflow"
      layout="compact"
      scopeMotion="reduced"
      storyApi={{ commands: emptyCommands, models: longGroupedModels }}
    >
      <CompactOverflowEmptyRecoveryGrid />
    </ControlsShell>
  ),
};

export const LoadingProgressMotionTrace: Story = {
  render: () => (
    <ControlsShell
      label="loading progress motion trace"
      scopeMotion="slow"
      storyApi={{
        commandDelayMs: 2500,
        modelDelayMs: 2500,
      }}
    >
      <UnifiedAIControlsGrid scopeMotion="slow" />
    </ControlsShell>
  ),
};
