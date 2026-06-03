import React from 'react';
import { MaterialSymbol } from '@nimbalyst/runtime';

interface FilesEditedSidebarProps {
  workstreamId: string;
  activeSessionId: string | null;
  workspacePath: string;
  onFileClick: (filePath: string) => void;
  width?: number;
  worktreeId?: string | null;
  worktreePath?: string | null;
  isGitRepo?: boolean;
}

const reviewFiles = [
  ['M', 'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx'],
  ['A', 'packages/electron/src/renderer/stories/AgentModeShellDesignWorkflow.stories.tsx'],
  ['M', 'docs/design-iteration-source-map.json'],
];

const longReviewFiles = [
  ['M', 'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.with-very-long-design-iteration-handoff-name.tsx'],
  ['A', 'forks/nimbalyst/output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-compact-overflow-proof-path-for-review.png'],
  ['M', 'docs/design-iteration-source-map-with-source-mapping-and-agent-handoff-metadata.json'],
  ['!', 'Source mapping evidence remains the active mapping path for this milestone'],
];

export function FilesEditedSidebar({
  workstreamId,
  activeSessionId,
  workspacePath,
  onFileClick,
  width = 286,
  worktreeId,
  worktreePath,
  isGitRepo = false,
}: FilesEditedSidebarProps) {
  const isLongOverflow = workstreamId.includes('overflow');
  const files = isLongOverflow ? longReviewFiles : reviewFiles;
  const hasActiveSession = Boolean(activeSessionId);

  return (
    <div
      className="files-edited-sidebar agent-elements-files-edited-agent-mode agent-elements-edit-panel flex h-full shrink-0 flex-col bg-[var(--an-tool-background)] text-[var(--an-tool-color)]"
      data-agent-elements-shell="agent-mode-files-edited"
      data-component="FilesEditedSidebar"
      data-testid="agent-elements-agent-mode-files-edited-sidebar"
      data-workspace-path={workspacePath}
      data-workstream-id={workstreamId}
      data-worktree-id={worktreeId ?? ''}
      data-worktree-path={worktreePath ?? ''}
      style={{ width }}
    >
      <div
        className="files-edited-sidebar__header agent-elements-files-edited-header flex shrink-0 items-center gap-2 border-b border-[var(--an-border-color)] bg-[var(--an-tool-background)] px-3 py-2"
        data-agent-elements-shell="files-edited-header"
        data-testid="agent-elements-files-edited-header"
      >
        <MaterialSymbol icon={isGitRepo ? 'account_tree' : 'rate_review'} size={16} />
        <div className="smarty-agent-mode-shell-files-title">
          <strong>Files Edited</strong>
          <span>{hasActiveSession ? 'current workstream' : 'no active session'}</span>
        </div>
      </div>
      <div
        className="files-edited-sidebar__content agent-elements-files-edited-content flex flex-1 flex-col overflow-hidden"
        data-agent-elements-shell="files-edited-content"
        data-testid="agent-elements-files-edited-content"
      >
        {hasActiveSession ? (
          <div className="smarty-agent-mode-shell-file-list">
            {files.map(([status, file]) => (
              <button
                key={file}
                className="smarty-agent-mode-shell-file-row"
                data-status={status}
                data-testid="files-edited-file-row"
                type="button"
                onClick={() => onFileClick(`${workspacePath}/${file}`)}
              >
                <span className="smarty-agent-mode-shell-file-status" data-testid="files-edited-file-status">
                  {status}
                </span>
                <span>{file}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="smarty-agent-mode-shell-empty-files" data-testid="agent-elements-files-edited-empty">
            <MaterialSymbol icon="draft" size={18} />
            <strong>No file changes yet</strong>
            <span>Files Edited stays available, but remains quiet until an attached agent modifies source.</span>
          </div>
        )}
      </div>
    </div>
  );
}
