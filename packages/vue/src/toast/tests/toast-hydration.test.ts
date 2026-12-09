// @vitest-environment jsdom
import { createSSRApp, h, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, ToastViewport, useToastManager, type ToastManager } from '../index';
import { flush, resetToastBrowser, roots, stubToastBrowser } from './fixtures';

let mounted: App | undefined;
let manager: ToastManager | undefined;
beforeEach(() => {
  stubToastBrowser();
  vi.useFakeTimers();
});
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  resetToastBrowser();
});

function makeApp(): App {
  return createSSRApp({
    render: () =>
      h(ToastProvider, null, () => [
        h('main', 'Page'),
        h({
          setup() {
            manager = useToastManager();
            return () => null;
          },
        }),
        h(ToastViewport),
      ]),
  });
}

describe('Toast hydration', () => {
  it('hydrates without a warning, then makes the layer and shows a toast', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp());
    const serverHtml = container.innerHTML;
    mounted = makeApp();
    mounted.mount(container);
    expect(container.innerHTML.replaceAll(/<!--.*?-->/g, '')).toBe(serverHtml.replaceAll(/<!--.*?-->/g, ''));
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    await flush(20);
    expect(document.querySelector('.cck-toast__viewport')).not.toBeNull();
    manager?.add({ id: 'a', description: 'Hello', duration: 0 });
    await flush(20);
    expect(roots()).toHaveLength(1);
    expect(error).not.toHaveBeenCalled();
  });
});
