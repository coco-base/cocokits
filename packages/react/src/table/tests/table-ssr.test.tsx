// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Example } from './fixtures';

describe('Table on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the start sort, the open row and its unhidden detail row', () => {
    const html = renderToString(
      <Example defaultSort={{ column: 'total', direction: 'descending' }} defaultExpandedKeys={['b']} />,
    );
    expect(html).toMatch(/<th\b[^>]*aria-sort="descending"/);
    expect(html.match(/aria-sort=/g)).toHaveLength(1);
    expect(html).toMatch(/<button\b[^>]*aria-expanded="true"/);
    const details = [...html.matchAll(/<tr\b[^>]*class="cck-table__detail-row"[^>]*>/g)].map((match) => match[0]);
    expect(details).toHaveLength(2);
    expect(details[0]).toContain('hidden=""');
    expect(details[1]).not.toContain('hidden');
    expect(html).toContain('Detail of Ada');
  });

  it('points the trigger at the id of its detail row', () => {
    const html = renderToString(<Example defaultExpandedKeys={['b']} />);
    const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    for (const id of controls) expect(html).toContain(`id="${id}"`);
    expect(controls).toHaveLength(2);
  });
});
