// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Autocomplete on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the input with the text of its value, the clear button, the hidden inputs and no list', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const inputs = [...html.matchAll(/<input\b[^>]*role="combobox"[^>]*>/gi)].map((match) => match[0]);
    expect(inputs).toHaveLength(2);
    expect(inputs[0]).toContain('class="cck-autocomplete__input"');
    expect(inputs[0]).toContain('aria-expanded="false"');
    expect(inputs[0]).not.toContain('aria-controls');
    expect(inputs[0]).not.toContain('name=');
    expect(inputs[0]).toMatch(/value="Pizza"/);
    const clear = /<button[^>]*class="cck-autocomplete__clear"[^>]*>/.exec(html)?.[0] ?? '';
    expect(clear).toContain('aria-label="Clear"');
    expect(clear).toContain('tabindex="-1"');
    expect(html).toMatch(/<input[^>]*aria-hidden="true"[^>]*name="dish"[^>]*value="Pizza"/);
    expect(html).toMatch(/name="side"[^>]*value="Rice"/);
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="option"');
    expect(html).not.toContain('cck-autocomplete__content');
  });
});
