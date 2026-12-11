// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Paginator on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the final markup: range text, nav, items and the Select trigger', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    expect(html).toContain('class="cck-paginator__controls"');
    expect(html).toMatch(/cck-paginator__range-label[^>]*>\s*31–40 of 237\s*</);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('cck-paginator__ellipsis');
    expect(html).toMatch(/<button\b[^>]*role="combobox"/);
    expect(html).not.toContain('role="listbox"');
  });
});
