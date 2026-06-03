import React, { forwardRef, useImperativeHandle } from 'react';
import { MaterialSymbol } from '@nimbalyst/runtime';

export interface WorkstreamEditorTabsRef {
  openFile: (filePath: string) => void;
  hasTabs: () => boolean;
  getActiveFilePath: () => string | null;
  closeActiveTab: () => void;
  getActiveTab: () => { filePath: string; content: string } | null;
}

interface WorkstreamEditorTabsProps {
  workstreamId: string;
  workspacePath: string;
  basePath?: string;
}

const files = [
  'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.tsx',
  'packages/runtime/src/ui/AgentElements/AgentElementsPrimitives.css',
  'docs/design-iteration-source-map.json',
];

const longFiles = [
  'packages/electron/src/renderer/components/AgentMode/AgentWorkstreamPanel.with-very-long-design-iteration-handoff-name.tsx',
  'forks/nimbalyst/output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-compact-overflow-proof-path-for-review.png',
  'docs/design-iteration-source-map-with-code-connect-equivalent-and-agent-handoff-metadata.json',
];

export const WorkstreamEditorTabs = forwardRef<WorkstreamEditorTabsRef, WorkstreamEditorTabsProps>(
  function WorkstreamEditorTabs({ workstreamId, workspacePath, basePath }, ref) {
    const isLongOverflow = workstreamId.includes('overflow');
    const storyFiles = isLongOverflow ? longFiles : files;
    const code = isLongOverflow
      ? `const proofArtifactPath = "forks/nimbalyst/output/playwright/design-iteration-agent-mode-shell-lab/agent-mode-shell-compact-overflow.png";
const sourceMapEntry = "agent-mode-shell:compactResponsive:longOverflow:figmaCodeConnectEquivalent";
const designerHandoff = "Keep shell controls reachable, truncate file labels, and wrap source-map metadata without horizontal page overflow.";`
      : `const layoutMode = useAtomValue(workstreamLayoutModeAtom(workstreamId));
const sidebarVisible = useAtomValue(workstreamFilesSidebarVisibleAtom(workstreamId));

return (
  <AgentWorkstreamPanel data-layout-mode={layoutMode} />
);`;

    useImperativeHandle(ref, () => ({
      openFile: () => {},
      hasTabs: () => true,
      getActiveFilePath: () => storyFiles[0],
      closeActiveTab: () => {},
      getActiveTab: () => ({
        filePath: storyFiles[0],
        content: 'export const agentModeShell = "design-workflow";',
      }),
    }), [storyFiles]);

    return (
      <div
        className="workstream-editor-tabs agent-elements-workstream-editor-tabs flex h-full flex-col overflow-hidden bg-[var(--an-background)] text-[var(--an-foreground)]"
        data-agent-elements-shell="workstream-editor-tabs"
        data-base-path={basePath ?? workspacePath}
        data-testid="agent-elements-workstream-editor-tabs"
        data-workstream-id={workstreamId}
      >
        <div
          className="workstream-editor-header agent-elements-workstream-editor-tabs-header shrink-0 border-b border-[var(--an-border-color)] bg-[var(--an-background-secondary)]"
          data-agent-elements-shell="workstream-editor-tabs-header"
          data-testid="agent-elements-workstream-editor-tabs-header"
        >
          <div className="smarty-agent-mode-shell-editor-tabs">
            {storyFiles.map((file, index) => (
              <button
                key={file}
                className="smarty-agent-mode-shell-editor-tab"
                data-active={index === 0 ? 'true' : 'false'}
                type="button"
              >
                <MaterialSymbol icon={index === 2 ? 'data_object' : 'draft'} size={14} />
                <span>{file.split('/').pop()}</span>
              </button>
            ))}
          </div>
        </div>
        <div
          className="workstream-editor-tabs-content agent-elements-workstream-editor-tabs-content min-h-0 flex-1 overflow-hidden bg-[var(--an-background)]"
          data-agent-elements-shell="workstream-editor-tabs-content"
          data-testid="agent-elements-workstream-editor-tabs-content"
        >
          <div className="smarty-agent-mode-shell-code-pane">
            <div className="smarty-agent-mode-shell-code-gutter">
              <span>102</span>
              <span>103</span>
              <span>104</span>
              <span>105</span>
              <span>106</span>
            </div>
            <pre aria-label="Open Agent Mode shell source">
              <code>{code}</code>
            </pre>
          </div>
        </div>
      </div>
    );
  },
);

WorkstreamEditorTabs.displayName = 'WorkstreamEditorTabs';
