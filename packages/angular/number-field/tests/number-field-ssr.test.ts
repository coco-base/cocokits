// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './number-field-ssr-fixtures';

/** The attributes of every opening tag whose name matches, as a name to value map. */
function tags(html: string, tag: string): Record<string, string | undefined>[] {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'g'))].map((match) =>
    Object.fromEntries([...match[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2]])),
  );
}

describe('Number field on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the formatted text for null, a number, a EUR price and a fa-IR number', async () => {
    const inputs = tags(await renderOnServer(), 'input').filter((input) => input.role === 'spinbutton');
    expect(inputs.map((input) => input.value ?? '')).toEqual(['', '1,234.5', '\u20AC1,234.50', '\u06F1\u06F2']);
  });

  it('renders the roles, the id of the field, the description and the hidden input', async () => {
    const html = await renderOnServer();
    const inputs = tags(html, 'input');
    const first = inputs.find((input) => input.role === 'spinbutton');
    expect(first?.id).toBe('qty-field-control');
    expect(first?.['aria-describedby']).toBe('qty-field-hint-1');
    expect(first?.['aria-required']).toBe('true');
    expect(first?.name).toBeUndefined();
    expect(first?.inputmode).toBe('decimal');
    expect(tags(html, 'cck-number-field').every((root) => root.role === 'group')).toBe(true);
    expect(inputs.filter((input) => input['aria-hidden'] === 'true').map((input) => input.name)).toEqual(['qty']);
    expect(tags(html, 'button').every((button) => button.type === 'button' && button.tabindex === '-1')).toBe(true);
  });
});
