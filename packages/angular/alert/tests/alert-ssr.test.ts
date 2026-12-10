// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderOnServer } from './fixtures';

describe('Alert on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders every class, the role and aria-hidden, and no style', async () => {
    const html = (await renderOnServer()).replace(/<!--[^>]*-->/g, '');
    const alerts = html.match(/<cck-alert [^>]*>/g) ?? [];
    expect(alerts).toHaveLength(3);
    expect(alerts[0]).toMatch(/class="cck-alert"/);
    expect(alerts[0]).toContain('role="alert"');
    expect(alerts[1]).toContain('role="status"');
    expect(alerts[2]).not.toContain('role=');
    expect(html).toMatch(/<cck-alert-icon[^>]*aria-hidden="true"/);
    for (const cls of ['icon', 'content', 'title', 'description', 'actions']) {
      expect(html).toContain(`cck-alert__${cls}`);
    }
    expect(html).not.toContain('style=');
  });
});
