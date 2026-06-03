import type { ReactNode } from 'react';

interface SessionTranscriptProps {
  additionalTeammates?: Array<{ agentId: string; status: string }>;
  hideSidebar?: boolean;
  mode?: string;
  sessionId: string;
  waitingForNoun?: string;
  workspacePath: string;
}

function TranscriptRow({
  children,
  role,
  status,
}: {
  children: ReactNode;
  role: string;
  status: string;
}) {
  return (
    <div
      className="smarty-meta-agent-transcript-row"
      data-role={role}
      data-status={status}
      data-testid="meta-agent-transcript-row"
    >
      <div className="smarty-meta-agent-transcript-row-meta">
        <span>{role}</span>
        <span>{status}</span>
      </div>
      <div className="smarty-meta-agent-transcript-row-body">{children}</div>
    </div>
  );
}

export function SessionTranscript({
  additionalTeammates = [],
  hideSidebar = true,
  mode = 'agent',
  sessionId,
  waitingForNoun = 'session',
  workspacePath,
}: SessionTranscriptProps) {
  return (
    <div
      className="smarty-meta-agent-transcript-shim"
      data-hide-sidebar={String(hideSidebar)}
      data-mode={mode}
      data-session-id={sessionId}
      data-teammates={additionalTeammates.length}
      data-testid="meta-agent-transcript-shim"
      data-waiting-for-noun={waitingForNoun}
      data-workspace-path={workspacePath}
    >
      <TranscriptRow role="Paul" status="request">
        Compare the active review packet against Storybook and keep each
        delegated agent tied to source, proof, and open gates.
      </TranscriptRow>
      <TranscriptRow role="Meta-agent" status="delegating">
        I split the work into source-map verification, motion proof, Figma
        packet refresh, and reviewer-readiness checks.
      </TranscriptRow>
      <div className="smarty-meta-agent-teammate-strip" data-testid="meta-agent-teammate-strip">
        {additionalTeammates.length === 0 ? (
          <span>No child sessions running</span>
        ) : (
          additionalTeammates.map((teammate) => (
            <span key={teammate.agentId} data-status={teammate.status}>
              {teammate.agentId}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
