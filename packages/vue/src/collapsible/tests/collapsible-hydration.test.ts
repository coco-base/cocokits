// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { createSSRApp, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { collapsibleView, type CollapsibleViewOptions } from './fixtures';

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (options: CollapsibleViewOptions): App => createSSRApp({ render: collapsibleView(options) });

async function hydrate(options: CollapsibleViewOptions): Promise<{ container: HTMLElement; serverHtml: string }> {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = await renderToString(makeApp(options));
  const serverHtml = container.innerHTML;
  mounted = makeApp(options);
  mounted.mount(container);
  expect(error).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  return { container, serverHtml };
}

describe('Collapsible hydration', () => {
  it('hydrates closed markup without a mismatch and changes nothing, then a click toggles', async () => {
    const { container, serverHtml } = await hydrate({});
    expect(container.innerHTML).toBe(serverHtml);
    const trigger = container.querySelector<HTMLElement>('.cck-collapsible__trigger');
    if (!trigger) throw new Error('no trigger');
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('.cck-collapsible__content')?.hasAttribute('hidden')).toBe(false);
  });

  it('hydrates open, disabled and kept-mounted content', async () => {
    const open = await hydrate({ root: { defaultOpen: true } });
    expect(open.container.innerHTML).toBe(open.serverHtml);
    mounted?.unmount();
    document.body.innerHTML = '';
    const kept = await hydrate({ root: { disabled: true }, content: { forceMount: true } });
    expect(kept.container.innerHTML).toBe(kept.serverHtml);
  });
});
