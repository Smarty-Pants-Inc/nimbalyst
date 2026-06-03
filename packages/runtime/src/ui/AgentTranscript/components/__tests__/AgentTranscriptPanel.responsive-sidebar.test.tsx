import React from 'react';
import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentTranscriptPanel } from '../AgentTranscriptPanel';

vi.mock('../RichTranscriptView', async () => {
  const React = await import('react');

  return {
    RichTranscriptView: React.forwardRef(function MockRichTranscriptView(_props: unknown, ref) {
      React.useImperativeHandle(ref, () => ({
        scrollToMessage: () => {},
        scrollToTop: () => {},
      }));

      return <div data-testid="mock-rich-transcript-view">Transcript</div>;
    }),
  };
});

vi.mock('../FileEditsSidebar', () => ({
  FileEditsSidebar: () => (
    <aside data-testid="agent-elements-files-edited-sidebar">Files Edited</aside>
  ),
}));

const sessionData = {
  id: 'session-1',
  messages: [],
  metadata: {},
  provider: 'openai-codex',
  workspacePath: '/workspace',
} as any;

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  });
}

describe('AgentTranscriptPanel responsive Files Edited sidebar', () => {
  beforeEach(() => {
    localStorage.clear();
    setViewportWidth(700);
    (window as any).electronAPI = {
      invoke: vi.fn().mockResolvedValue({
        success: true,
        files: [
          {
            filePath: '/workspace/src/app.ts',
            linkType: 'edited',
            metadata: { operation: 'edit' },
            timestamp: '2026-05-30T10:00:00.000Z',
          },
        ],
      }),
      on: vi.fn(),
      off: vi.fn(),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    delete (window as any).electronAPI;
  });

  it('auto-collapses the Files Edited sidebar on narrow transcript panels when no user preference exists', async () => {
    render(
      <AgentTranscriptPanel
        sessionId="session-1"
        sessionData={sessionData}
      />,
    );

    await waitFor(() => {
      expect(screen.queryByTestId('agent-elements-files-edited-sidebar')).not.toBeInTheDocument();
    });

    expect(document.querySelector('.agent-transcript-panel')).toHaveAttribute(
      'data-files-sidebar-collapsed',
      'true',
    );
  });

  it('respects an explicit stored user preference to keep the sidebar open on narrow panels', async () => {
    localStorage.setItem('agent-transcript-sidebar-session-1', 'false');

    render(
      <AgentTranscriptPanel
        sessionId="session-1"
        sessionData={sessionData}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('agent-elements-files-edited-sidebar')).toBeInTheDocument();
    });

    expect(document.querySelector('.agent-transcript-panel')).toHaveAttribute(
      'data-files-sidebar-collapsed',
      'false',
    );
  });
});
