// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Skeleton on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders two empty elements with aria-hidden "true", the theme attributes and no style', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const tags = html.match(/<cck-skeleton[^>]*><\/cck-skeleton>/g) ?? [];
    expect(tags).toHaveLength(2);
    expect(tags[0]).toContain('class="cck-skeleton"');
    expect(tags[0]).toContain('aria-hidden="true"');
    expect(tags[1]).toContain('aria-hidden="true"');
    expect(tags[1]).toContain('class="mine cck-skeleton"');
    for (const tag of tags) {
      expect(tag).toContain('data-shape="text"');
      expect(tag).toContain('data-animation="pulse"');
      expect(tag).not.toContain('style=');
      expect(tag).not.toContain('role=');
    }
  });
});
