// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Collapsible on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders classes, state, ARIA, the content id, hidden when closed and the children when open', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const triggers = [...html.matchAll(/<button\b[^>]*class="cck-collapsible__trigger"[^>]*>/g)].map((m) => m[0]);
    expect(triggers).toHaveLength(3);
    expect(triggers.map((tag) => /aria-expanded="(true|false)"/.exec(tag)?.[1])).toEqual(['false', 'true', 'false']);
    expect(triggers[2]).toContain('disabled=""');
    for (const tag of triggers) expect(tag).toMatch(/type="button"/);
    const contents = [...html.matchAll(/<cck-collapsible-content\b[^>]*>/g)].map((m) => m[0]);
    expect(contents.map((tag) => tag.includes('hidden'))).toEqual([true, false, true]);
    for (const [index, tag] of contents.entries()) {
      const id = /\bid="([^"]+)"/.exec(tag)?.[1] ?? '';
      expect(id).not.toBe('');
      expect(triggers[index]).toContain(`aria-controls="${id}"`);
      expect(tag).toContain('class="cck-collapsible__content"');
    }
    expect(html).toContain('Returns body');
    expect(html).not.toContain('Shipping body');
    expect(html).not.toContain('Locked body');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('--collapsible-content');
  });
});
