// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, Full } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Paginator hydration', () => {
  it.each([
    ['the window centred on page 4', <Example key="c" defaultPageIndex={3} />],
    ['the default layout', <Example key="a" defaultPageIndex={1} />],
    [
      'page links with edges',
      <Full key="b" length={480} pageSizeOptions={[10, 25]} pageSize={10} showEdges defaultPageIndex={20} />,
    ],
  ])('hydrates %s without a mismatch and leaves the markup unchanged', (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    const serverHtml = container.innerHTML;
    render(ui, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeDefined();
  });
});
