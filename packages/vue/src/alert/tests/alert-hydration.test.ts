// @vitest-environment jsdom
import { createSSRApp, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fullAlert, view } from './fixtures';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Alert hydration', () => {
  it.each(['alert', 'status', 'none'] as const)('hydrates role %s without a mismatch', async (role) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const make = (): App => createSSRApp(view(() => fullAlert(role)));
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(make());
    const serverHtml = container.innerHTML;

    app = make();
    app.mount(container);

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
  });
});
