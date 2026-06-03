import React from 'react';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { AIInput } from '../AIInput';

const cssPath = path.join(
  process.cwd(),
  'packages/runtime/src/ui/AIInput/AIInput.css'
);

describe('AIInput', () => {
  it('keeps stable semantic markers for composer review and automation', () => {
    const onChange = vi.fn();
    const onSend = vi.fn();
    const onAttachmentRemove = vi.fn();

    render(
      <AIInput
        attachments={[
          {
            addedAt: 1,
            filename: 'design-iteration-workflow-goal.md',
            filepath: '/workspace/docs/design-iteration-workflow-goal.md',
            id: 'goal',
            mimeType: 'text/markdown',
            size: 4096,
            type: 'document',
          },
        ]}
        onAttachmentRemove={onAttachmentRemove}
        onChange={onChange}
        onSend={onSend}
        value="Review the composer focus motion."
      />
    );

    expect(screen.getByTestId('ai-input')).toHaveAttribute('data-component', 'AIInput');
    expect(screen.getByTestId('ai-input-wrapper')).toHaveClass('ai-input-wrapper');
    expect(screen.getByTestId('ai-input-field')).toHaveClass('ai-input-field');
    expect(screen.getByTestId('ai-input-send-button')).toHaveClass('ai-input-send-button');
    expect(screen.getByTestId('ai-input-attachments')).toHaveClass('ai-input-attachments');
    expect(screen.getByTestId('ai-input-attachment')).toHaveTextContent('design-iteration-workflow-goal.md');

    fireEvent.click(screen.getByTestId('ai-input-send-button'));
    expect(onSend).toHaveBeenCalledWith('Review the composer focus motion.');

    fireEvent.click(screen.getByTestId('ai-input-attachment-remove'));
    expect(onAttachmentRemove).toHaveBeenCalledWith('goal');
  });

  it('uses shared Agent Elements motion tokens for composer transitions', () => {
    const css = fs.readFileSync(cssPath, 'utf8');

    expect(css).toContain('--ai-input-motion-duration-fast: var(--an-motion-duration-fast, 150ms);');
    expect(css).toContain('--ai-input-motion-duration-entry: var(--an-motion-duration-entry, 180ms);');
    expect(css).toContain('--ai-input-motion-duration-pulse: var(--an-motion-duration-pulse, 1.2s);');
    expect(css).toContain('--ai-input-motion-ease-out: var(--an-motion-ease-out, cubic-bezier(0.16, 1, 0.3, 1));');
    expect(css).toContain('border-color var(--ai-input-motion-duration-fast) var(--ai-input-motion-ease-out)');
    expect(css).toContain('transform var(--ai-input-motion-duration-fast) var(--ai-input-motion-ease-out)');
    expect(css).toContain('animation: spin var(--ai-input-motion-duration-pulse) linear infinite;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
