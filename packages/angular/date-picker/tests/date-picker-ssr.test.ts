// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './date-picker-ssr-fixtures';

describe('Date picker on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the root, the fields, the trigger and the hidden inputs, and no popup', async () => {
    const html = await renderOnServer();
    expect(html).toContain('cck-date-picker__segment');
    expect(html).toContain('cck-date-picker__trigger');
    expect(html).toContain('aria-label="Open calendar"');
    expect(html).toMatch(/<input\b[^>]*name="visit"[^>]*value="2026-12-05"/);
    expect(html).toMatch(/<input\b[^>]*name="from"[^>]*value="2026-12-05"/);
    expect(html).toMatch(/<input\b[^>]*name="to"[^>]*value="2026-12-12"/);
    expect(html).not.toContain('<cck-popover-content');
  });

  it('resolves every reference of the markup', async () => {
    const html = await renderOnServer();
    const ids = new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]));
    const references = [
      ...[...html.matchAll(/\saria-(?:describedby|labelledby|controls)="([^"]*)"/g)].flatMap((match) =>
        match[1].split(' '),
      ),
    ];
    for (const reference of references) expect(ids.has(reference), reference).toBe(true);
  });
});
