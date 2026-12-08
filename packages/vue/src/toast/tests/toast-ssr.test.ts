import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { createToastManager, ToastProvider, ToastViewport, useToastManager } from '../index';

describe('Toast server render', () => {
  it('renders the page and no layer, viewport, toast or live region, and keeps nothing an add sends', async () => {
    const manager = createToastManager();
    const html = await renderToString(
      createSSRApp({
        render: () => h(ToastProvider, { toastManager: manager }, () => [h('main', 'Page'), h(ToastViewport)]),
      }),
    );
    manager.add({ description: 'Late' });
    expect(html.replaceAll(/<!--.*?-->/g, '')).toBe('<main>Page</main>');
    expect(html).not.toContain('role="region"');
    expect(html).not.toContain('role="status"');
  });

  it('adds nothing on the server, but returns an id', async () => {
    let id = '';
    let count = -1;
    await renderToString(
      createSSRApp({
        render: () =>
          h(ToastProvider, null, () =>
            h({
              setup() {
                const toast = useToastManager();
                id = toast.add({ id: 'x', description: 'Hello' });
                count = toast.toasts.value.length;
                return () => null;
              },
            }),
          ),
      }),
    );
    expect(id).toBe('x');
    expect(count).toBe(0);
  });
});
