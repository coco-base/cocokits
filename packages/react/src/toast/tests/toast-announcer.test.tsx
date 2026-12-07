// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Example, advance, stubPopover } from './fixtures';

beforeEach(() => {
  stubPopover();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const region = (live: 'polite' | 'assertive'): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[role="status"][aria-live="${live}"]`);
  if (!element) throw new Error(`no ${live} region`);
  return element;
};

describe('Toast announcer', () => {
  it('says the text of a low priority toast in the polite region one frame later and clears it after 1000 ms', async () => {
    render(
      <Example
        options={{
          title: 'Saved',
          description: 'All good',
          actionProps: { label: 'Undo', altText: 'Undo the save' },
          duration: 0,
        }}
      />,
    );
    expect(region('polite').textContent).toBe('');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(100);
    expect(region('polite').textContent).toBe('Saved All good Undo the save');
    expect(region('assertive').textContent).toBe('');
    await advance(1100);
    expect(region('polite').textContent).toBe('');
  });

  it('uses the assertive region for high priority and leaves the action and close text out', async () => {
    render(
      <Example options={{ description: 'Failed', priority: 'high', actionProps: { label: 'Retry' }, duration: 0 }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(100);
    expect(region('assertive').textContent).toBe('Failed');
    expect(region('polite').textContent).toBe('');
  });

  it('has no live attribute on the root or the viewport', async () => {
    render(<Example options={{ description: 'x', duration: 0 }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(100);
    expect(document.querySelector('.cck-toast')?.hasAttribute('aria-live')).toBe(false);
    expect(document.querySelector('.cck-toast__viewport')?.hasAttribute('aria-live')).toBe(false);
  });
});
