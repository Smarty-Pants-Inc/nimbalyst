import React from 'react';
import { MaterialSymbol, ProviderIcon } from '@nimbalyst/runtime';
import type { SerializableDocumentContext } from '../../hooks/useDocumentContext';

export interface WorkstreamSessionTabsProps {
  workspacePath: string;
  workstreamId: string;
  sessions: string[];
  activeSessionId: string | null;
  onSessionSelect: (sessionId: string) => void;
  onFileClick?: (filePath: string) => void;
  worktreeId?: string | null;
  onAddSessionToWorktree?: (worktreeId: string) => Promise<void>;
  onCreateWorktreeSession?: (worktreeId: string) => Promise<string | null>;
  onSessionArchive?: (sessionId: string) => void;
  onSessionUnarchive?: (sessionId: string) => void;
  onSessionRename?: (sessionId: string, newName: string) => void;
  getDocumentContext?: () => Promise<SerializableDocumentContext>;
  collapseTranscript?: boolean;
}

const titles: Record<string, string> = {
  'agent-shell-alpha': 'Design packet wiring',
  'agent-shell-beta': 'Motion token pass',
  'agent-shell-gamma': 'Figma packet upload',
  'agent-shell-long-overflow': 'Source map packet with an intentionally long shell handoff title',
  'agent-shell-loading': 'Streaming shell coverage proof',
  'agent-shell-error': 'Blocked recovery handoff',
};

const sessionProfiles: Record<string, {
  body: string;
  fileLabel: string;
  filePath: string;
  model: string;
  provider: 'anthropic' | 'openai-codex';
  status: 'idle' | 'loading' | 'error' | 'running';
}> = {
  'agent-shell-alpha': {
    body: 'Mapping Agent Mode shell states to Storybook, Figma packet nodes, and the source manifest.',
    fileLabel: 'Open AgentWorkstreamPanel.tsx',
    filePath: 'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx',
    model: 'gpt-5.5',
    provider: 'openai-codex',
    status: 'running',
  },
  'agent-shell-beta': {
    body: 'Checking motion token pacing across split layout controls, session tabs, and Files Edited handoff.',
    fileLabel: 'Open AgentElementsPrimitives.css',
    filePath: 'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css',
    model: 'gpt-5.5',
    provider: 'openai-codex',
    status: 'loading',
  },
  'agent-shell-gamma': {
    body: 'Reviewing Figma packet metadata through the source-map evidence path for this milestone.',
    fileLabel: 'Open design-iteration-source-map.json',
    filePath: 'docs/design-iteration-source-map.json',
    model: 'claude-sonnet-4.5',
    provider: 'anthropic',
    status: 'idle',
  },
  'agent-shell-long-overflow': {
    body: 'Stress testing compact responsive behavior with long source paths, long tags, and truncated handoff labels while keeping the production shell readable.',
    fileLabel: 'Open long source map proof path',
    filePath: 'forks/nimbalyst/output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-compact-overflow.png',
    model: 'gpt-5.5',
    provider: 'openai-codex',
    status: 'running',
  },
  'agent-shell-loading': {
    body: 'Loading current proof artifacts and streaming the next shell-state checklist into the designer cockpit.',
    fileLabel: 'Open loading coverage packet',
    filePath: 'forks/nimbalyst/output/design-review-bundle/proof-packs/agent-mode-shell.md',
    model: 'gpt-5.5',
    provider: 'openai-codex',
    status: 'loading',
  },
  'agent-shell-error': {
    body: 'Recovery path: source mapping evidence keeps Paul and agents moving from local proof while real Code Connect stays a future promotion path.',
    fileLabel: 'Open recovery ledger entry',
    filePath: 'docs/design-iteration-workflow-ledger.md',
    model: 'claude-sonnet-4.5',
    provider: 'anthropic',
    status: 'error',
  },
};

export function WorkstreamSessionTabs({
  workspacePath,
  workstreamId,
  sessions,
  activeSessionId,
  onSessionSelect,
  onFileClick,
  collapseTranscript = false,
}: WorkstreamSessionTabsProps) {
  if (sessions.length === 0 || workstreamId.includes('empty')) {
    return (
      <div
        className="workstream-session-tabs-empty agent-elements-workstream-session-tabs-empty flex h-full items-center justify-center bg-[var(--an-background-secondary)] px-[var(--an-spacing-lg)] text-sm text-[var(--an-foreground-muted)]"
        data-agent-elements-shell="workstream-session-tabs-empty"
        data-testid="agent-elements-workstream-session-tabs-empty"
      >
        <div className="smarty-agent-mode-shell-empty-state">
          <MaterialSymbol icon="inbox" size={18} />
          <strong>No sessions in this workstream</strong>
          <span>Create or attach an agent session before the shell has transcript, editor, or file-change state to supervise.</span>
        </div>
      </div>
    );
  }

  const activeProfile = sessionProfiles[activeSessionId ?? ''] ?? sessionProfiles[sessions[0]] ?? sessionProfiles['agent-shell-alpha'];

  return (
    <div
      className="workstream-session-tabs agent-elements-workstream-session-tabs flex h-full flex-col overflow-hidden bg-[var(--an-background)] text-[var(--an-foreground)]"
      data-agent-elements-shell="workstream-session-tabs"
      data-collapse-transcript={String(collapseTranscript)}
      data-testid="agent-elements-workstream-session-tabs"
      data-workspace-path={workspacePath}
      data-workstream-id={workstreamId}
    >
      <div
        className="session-tab-bar agent-elements-workstream-session-tab-bar flex shrink-0 flex-wrap items-center gap-[var(--an-spacing-xxs)] border-b border-t border-[var(--an-border-color)] bg-[var(--an-background-secondary)] px-[var(--an-spacing-lg)] py-[var(--an-spacing-xs)]"
        data-agent-elements-shell="workstream-session-tab-bar"
        data-testid="agent-elements-workstream-session-tab-bar"
      >
        {sessions.map((sessionId, index) => {
          const isActive = sessionId === activeSessionId;
          const profile = sessionProfiles[sessionId] ?? sessionProfiles['agent-shell-alpha'];
          const isProcessing = profile.status === 'loading' || (profile.status === 'running' && index === 1);
          return (
            <button
              key={sessionId}
              className="session-tab agent-elements-session-tab smarty-agent-mode-shell-session-tab"
              data-active={isActive ? 'true' : 'false'}
              data-component="SessionTab"
              data-processing={isProcessing ? 'true' : 'false'}
              data-testid={`agent-elements-session-tab-${sessionId}`}
              type="button"
              onClick={() => onSessionSelect(sessionId)}
            >
              {isProcessing && <span className="session-tab-processing-dot" />}
              <ProviderIcon provider={profile.provider} size={14} />
              <span>{titles[sessionId] ?? `Session ${index + 1}`}</span>
            </button>
          );
        })}
        <button className="agent-elements-new-session-tab-button smarty-agent-mode-shell-new-tab" type="button">
          <MaterialSymbol icon="add" size={15} />
        </button>
      </div>

      <div
        className="workstream-session-tabs-content agent-elements-workstream-session-tabs-content overflow-hidden bg-[var(--an-background)]"
        data-agent-elements-shell="workstream-session-tabs-content"
        data-testid="agent-elements-workstream-session-tabs-content"
      >
        {collapseTranscript ? (
          <div className="smarty-agent-mode-shell-collapsed-transcript">
            <MaterialSymbol icon="forum" size={16} />
            <span>Transcript collapsed while editor is focused</span>
          </div>
        ) : (
          <div className="smarty-agent-mode-shell-transcript">
            <div
              className="smarty-agent-mode-shell-transcript-row"
              data-status={activeProfile.status}
              data-testid="agent-elements-transcript-row"
            >
              <div className="smarty-agent-mode-shell-identity-row">
                <span>{activeProfile.provider === 'anthropic' ? 'Claude' : 'Codex'}</span>
                <span>{activeProfile.model}</span>
                <span data-status={activeProfile.status}>{activeProfile.status}</span>
              </div>
              <p>{activeProfile.body}</p>
            </div>
            <button
              className="smarty-agent-mode-shell-file-link"
              type="button"
              onClick={() => onFileClick?.(`${workspacePath}/${activeProfile.filePath}`)}
            >
              <MaterialSymbol icon="open_in_new" size={14} />
              <span>{activeProfile.fileLabel}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
