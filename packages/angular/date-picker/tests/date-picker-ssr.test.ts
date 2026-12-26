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
    // The order of the attributes is Angular's own, so each input is read on its own.
    const inputs = [...html.matchAll(/<input\b[^>]*>/g)].map((match) => match[0]);
    for (const [name, value] of [
      ['visit', '2026-12-05'],
      ['from', '2026-12-05'],
      ['to', '2026-12-12'],
    ]) {
      expect(inputs.find((input) => input.includes(`name="${name}"`))).toContain(`value="${value}"`);
    }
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
