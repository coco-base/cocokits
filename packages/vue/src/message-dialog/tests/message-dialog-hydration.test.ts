// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/vue';
import { createSSRApp, h, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog, MessageDialogProvider } from '../index';
import { Grab, stubTopLayer } from './fixtures';

let mounted: App | undefined;
beforeEach(stubTopLayer);
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const makeApp = (): App =>
  createSSRApp({
    render: () =>
      h(MessageDialogProvider, null, () => [
        h(Grab),
        h('p', 'app'),
        h(ConfirmDialog, { defaultOpen: true, title: 'Delete?', description: 'Sure?' }),
      ]),
  });

describe('The message dialogs hydrate', () => {
  it('hydrates without a mismatch or a warning, and an open template form mounts after hydration', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp());
    const serverHtml = container.innerHTML;
    expect(serverHtml.replaceAll(/<!--.*?-->/g, '')).toBe('<p>app</p>');
    mounted = makeApp();
    mounted.mount(container);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('alertdialog', { name: 'Delete?' })).toBeTruthy();
    });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
