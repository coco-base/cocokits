// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tooltip } from '../index';
import { stubTopLayer, tooltipDescription } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const ROWS: readonly {
  readonly row: string;
  readonly content: readonly ReactNode[];
  readonly expected: string | null;
}[] = [
  {
    row: 'a title and a description (text beside them ignored)',
    content: [
      'beside',
      <Tooltip.Title key="t">Copy link</Tooltip.Title>,
      <Tooltip.Description key="d">Copies the address</Tooltip.Description>,
    ],
    expected: 'Copy link Copies the address',
  },
  { row: 'text only, trimmed', content: ['  Copy the link  '], expected: 'Copy the link' },
  { row: 'an arrow beside text', content: ['Copy the link', <Tooltip.Arrow key="a" />], expected: null },
  { row: 'another element', content: ['Copy ', <b key="b">the</b>, ' link'], expected: null },
  { row: 'nothing', content: [], expected: null },
];

describe('Tooltip closed description of rich content', () => {
  it.each(ROWS)('describes the closed trigger for $row', async ({ content, expected }) => {
    render(
      <Tooltip.Root>
        <Tooltip.Trigger aria-label="Copy link">Copy</Tooltip.Trigger>
        <Tooltip.Content>{content}</Tooltip.Content>
      </Tooltip.Root>,
    );
    const trigger = screen.getByRole('button', { name: 'Copy link' });
    if (expected === null) {
      await Promise.resolve();
      expect(tooltipDescription()).toBeNull();
      expect(trigger.hasAttribute('aria-describedby')).toBe(false);
      return;
    }
    await waitFor(() => {
      expect(tooltipDescription()).not.toBeNull();
    });
    expect(tooltipDescription()?.textContent).toBe(expected);
    expect(tooltipDescription()?.id).toBe(trigger.getAttribute('aria-describedby'));
  });
});
