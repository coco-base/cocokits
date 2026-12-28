// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Calendar on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders both roots with the grids, the selection and one tab stop per root, and no today', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    expect((html.match(/class="cck-calendar"/g) ?? []).length).toBe(2);
    expect(html).toContain('December 2026');
    expect(html).toContain('January 2027');
    expect((html.match(/<table\b/g) ?? []).length).toBe(3);
    expect(html).toMatch(/<td[^>]*role="gridcell"[^>]*aria-selected="true"/);
    // The value is the focused date: one tab stop each; the range root focuses its start day.
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(2);
    expect(html).toMatch(/data-value="2026-12-10"[^>]*>|tabindex="0"[^>]*data-value="2026-12-10"/);
    // A server in another time zone must mark no wrong day: today is marked after mount only.
    expect(html).not.toContain('data-today');
    expect(html).not.toContain('aria-current');
    expect(html).toContain('aria-live="polite"');
    const tags = html.match(/<cck(-range)?-calendar(?=[\s>])[^>]*>/g) ?? [];
    expect(tags.map((tag) => [tag.startsWith('<cck-range-calendar'), tag.includes('data-range=""')])).toEqual([
      [false, false],
      [true, true],
    ]);
  });

  it('renders a calendar with autoFocus and does not throw', async () => {
    const html = await renderOnServer();
    expect(html).toMatch(/data-value="2026-12-10"/);
    expect(html.toLowerCase()).not.toContain('autofocus');
  });

  it('resolves every aria-labelledby inside the same html', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const ids = new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]));
    const references = [...html.matchAll(/aria-labelledby="([^"]*)"/g)].map((match) => match[1]);
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references) expect(ids.has(reference)).toBe(true);
  });
});
