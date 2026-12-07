// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './ssr-fixtures';

/** The opening tags as a name to value map. */
function tags(html: string, tag: string): Record<string, string | undefined>[] {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'g'))].map((match) =>
    Object.fromEntries([...match[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2]])),
  );
}

describe('Toggle group on the server', () => {
  it('renders the roles, states, data attributes and hidden inputs, and no tabindex', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const [single, multiple] = tags(html, 'cck-toggle-group');
    expect(single.role).toBe('radiogroup');
    expect(single['aria-orientation']).toBe('vertical');
    expect(single['data-orientation']).toBe('vertical');
    expect(single['aria-required']).toBe('true');
    expect(single['data-required']).toBeDefined();
    expect(single['data-multiple']).toBeUndefined();
    expect(multiple.role).toBe('group');
    expect(multiple['aria-orientation']).toBeUndefined();
    expect(multiple['data-multiple']).toBeDefined();
    const toggles = tags(html, 'button').filter((button) => button.class?.includes('cck-toggle'));
    expect(toggles.map((t) => t.role)).toEqual(['radio', 'radio', 'radio', undefined, undefined, undefined]);
    expect(toggles.map((t) => t['aria-checked'] ?? t['aria-pressed'])).toEqual([
      'false',
      'true',
      'false',
      'true',
      'true',
      'true',
    ]);
    expect(toggles.map((t) => t['data-pressed'] !== undefined)).toEqual([false, true, false, true, true, true]);
    expect(toggles.map((t) => t.disabled !== undefined)).toEqual([false, false, true, false, false, false]);
    expect(toggles.map((t) => t.tabindex)).toEqual(Array(6).fill(undefined));
    expect(toggles.every((t) => t.type === 'button')).toBe(true);
    const inputs = tags(html, 'input');
    expect(inputs.map((i) => [i.name, i.value])).toEqual([
      ['align', 'center'],
      ['style', 'italic'],
      ['style', 'bold'],
    ]);
    expect(inputs[0]?.required).toBeDefined();
  });
});
