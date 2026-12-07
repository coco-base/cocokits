// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Table on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the start sort, the open row and the unhidden detail row', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    expect(html).toContain('aria-sort="descending"');
    expect(html.match(/aria-sort=/g)).toHaveLength(1);
    const triggers = [...html.matchAll(/<button\b[^>]*cck-table__expand-trigger[^>]*>/g)].map((match) => match[0]);
    expect(triggers.map((tag) => /aria-expanded="(true|false)"/.exec(tag)?.[1])).toEqual(['true', 'false']);
    const details = [...html.matchAll(/<tr\b[^>]*cck-table__detail-row[^>]*>/g)].map((match) => match[0]);
    expect(details.map((tag) => tag.includes('hidden'))).toEqual([false, true]);
    expect(html).toContain('Detail B');
    expect(html).toMatch(/<tr\b[^>]*data-selected=""[^>]*cck-table__row/);
    expect(html).not.toMatch(/<tr\b[^>]*\s(value|selected|disabled)=/i);
  });
});
