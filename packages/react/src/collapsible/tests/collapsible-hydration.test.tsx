// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Collapsible hydration', () => {
  it.each([
    ['closed', false],
    ['open', true],
  ])('hydrates the %s server markup without a mismatch and changes no attribute', async (_name, defaultOpen) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Example defaultOpen={defaultOpen} />);
    const serverHtml = container.innerHTML;
    render(<Example defaultOpen={defaultOpen} />, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(container.innerHTML).not.toContain('--collapsible-content');

    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.getByRole('button', { name: 'Details' }).getAttribute('aria-expanded')).toBe(String(!defaultOpen));
  });

  it('hydrates force-mounted content', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ui = <Example forceMount />;
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    render(ui, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
  });
});
