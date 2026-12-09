// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Breadcrumb on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders every class, the name, aria-current, aria-hidden and both default icons', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    expect(/<nav\b[^>]*>/.exec(html)?.[0]).toMatch(
      /class="cck-breadcrumb"[^>]*aria-label="Breadcrumb"|aria-label="Breadcrumb"[^>]*class="cck-breadcrumb"/,
    );
    for (const part of ['list', 'item', 'link', 'page', 'separator', 'ellipsis']) {
      expect(html).toContain(`cck-breadcrumb__${part}`);
    }
    expect(/<cck-breadcrumb-page\b[^>]*>/.exec(html)?.[0]).toContain('aria-current="page"');
    expect(/<cck-breadcrumb-ellipsis\b[^>]*>/.exec(html)?.[0]).toContain('aria-hidden="true"');
    const separators = [...html.matchAll(/<li\b[^>]*cck-breadcrumb__separator[^>]*>/g)].map((match) => match[0]);
    expect(separators).toHaveLength(2);
    for (const separator of separators) expect(separator).toContain('aria-hidden="true"');
    expect(html.match(/data-icon="chevron-right"/g)).toHaveLength(2);
    expect(html.match(/data-icon="more"/g)).toHaveLength(1);
  });
});
