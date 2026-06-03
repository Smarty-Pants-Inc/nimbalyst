import React from 'react';

export interface TerminalPanelProps {
  terminalId: string;
  workspacePath: string;
  isActive: boolean;
  panelVisible?: boolean;
  onExit?: (exitCode: number) => void;
}

const outputByTerminalId: Record<string, string[]> = {
  'handoff-terminal-main': [
    '$ npm run build-storybook --workspace packages/electron',
    'Storybook 10.4.0 for react-vite started',
    'Built 7 components and 18 stories',
    '$ node scripts/verify-design-iteration-source-map.cjs',
    '7 surfaces, 7 Figma-mapped, 7 Storybook-mapped',
  ],
  'handoff-terminal-worktree': [
    '$ git diff -- packages/electron/src/renderer/components/MonacoDiffApprovalBar',
    'packages/electron/src/renderer/components/MonacoDiffApprovalBar/MonacoDiffApprovalBar.tsx',
    '$ npm run typecheck --workspace packages/electron',
    'No type errors found',
  ],
  'handoff-terminal-logs': [
    '$ tail -n 40 output/design-lab/agent-elements-running-app/live-preview-manifest.json',
    '"requiredMissingCount": 0',
    '"overlappingCardCount": 0',
  ],
};

export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  terminalId,
  workspacePath,
  isActive,
  panelVisible = true,
}) => {
  const output = outputByTerminalId[terminalId] ?? outputByTerminalId['handoff-terminal-main'];

  return (
    <section
      className="terminal-panel smarty-terminal-handoff-terminal-panel"
      data-active={String(isActive)}
      data-component="TerminalPanelStoryShim"
      data-panel-visible={String(panelVisible)}
      data-testid={`terminal-editor-handoff-terminal-panel-${terminalId}`}
      data-terminal-id={terminalId}
      data-workspace-path={workspacePath}
    >
      <div className="smarty-terminal-handoff-terminal-toolbar">
        <span>zsh</span>
        <span>{workspacePath.split('/').slice(-2).join('/')}</span>
      </div>
      <pre className="smarty-terminal-handoff-terminal-output" aria-label="Terminal output preview">
        {output.join('\n')}
      </pre>
    </section>
  );
};

export default TerminalPanel;
