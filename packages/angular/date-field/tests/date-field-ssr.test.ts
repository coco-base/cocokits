// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './date-field-ssr-fixtures';

/** The text of every `span` of a field, by the `data-type` it carries. */
const spans = (html: string, tag: string): string[] => {
  const field = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g');
  return [...html.matchAll(field)].map((match) =>
    [...match[1].replace(/<!--[^>]*-->/g, '').matchAll(/<span\b[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]).join('|'),
  );
};

describe('Date field and Time field on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the segments from the value and the locale, and the label texts when empty', async () => {
    const html = await renderOnServer();
    const dates = spans(html, 'cck-date-field');
    expect(dates[0]).toBe('12|/|5|/|2026');
    expect(dates[1]).toBe('mm|/|dd|/|yyyy');
    expect(dates[2]).toMatch(/^[۰-۹]+\|\/\|[۰-۹]+\|\/\|[۰-۹]+$/);
    expect(spans(html, 'cck-time-field')[0]).toBe('2|:|35| |PM');
  });

  it('renders the hidden inputs with the text a form sends', async () => {
    const html = await renderOnServer();
    const values = [...html.matchAll(/<input\b[^>]*aria-hidden="true"[^>]*>/g)].map((match) => match[0]);
    expect(values.some((input) => input.includes('value="2026-12-05"') && input.includes('required'))).toBe(true);
    expect(values.some((input) => input.includes('value="14:35"') && input.includes('name="at"'))).toBe(true);
  });

  it('names the segments from the locale and resolves every reference', async () => {
    const html = await renderOnServer();
    expect(html).toContain('aria-label="سال, Persian"');
    const ids = new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]));
    const references = [
      ...[...html.matchAll(/\sfor="([^"]*)"/g)].map((match) => match[1]),
      ...[...html.matchAll(/\saria-(?:describedby|labelledby)="([^"]*)"/g)].flatMap((match) => match[1].split(' ')),
    ];
    expect(references.length).toBeGreaterThanOrEqual(5);
    for (const reference of references) expect(ids.has(reference), reference).toBe(true);
  });
});
