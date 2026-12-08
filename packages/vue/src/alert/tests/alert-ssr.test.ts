// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { fullAlert, view } from './fixtures';

describe('Alert on the server', () => {
  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders every class, the role and aria-hidden', async () => {
    const html = await renderToString(createSSRApp(view(() => fullAlert())));
    for (const cls of ['cck-alert', '__icon', '__content', '__title', '__description', '__actions']) {
      expect(html).toContain(cls);
    }
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('style=');
  });

  it('leaves the role out for none', async () => {
    const html = await renderToString(createSSRApp(view(() => fullAlert('none'))));
    expect(html).not.toContain('role=');
    expect(h).toBeDefined();
  });
});
