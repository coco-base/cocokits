// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Example, advance, stubPopover, toastElements } from './fixtures';

beforeEach(() => {
  stubPopover();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Toast hydration', () => {
  it('hydrates without a mismatch, then makes the layer and shows a toast', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Example />);
    const serverHtml = container.innerHTML;
    expect(serverHtml).not.toContain('cck-toast');
    render(<Example />, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(10);
    expect(toastElements()).toHaveLength(1);
    expect(container.contains(toastElements()[0])).toBe(false);
  });
});
