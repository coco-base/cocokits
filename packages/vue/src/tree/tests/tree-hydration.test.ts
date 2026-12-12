// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { createSSRApp, h, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pick } from '../../internal/tests/mount-helpers';
import { treeFixture } from './fixtures';

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (start: Parameters<typeof treeFixture>[0]): App => {
  const { Host } = treeFixture(start);
  return createSSRApp({ render: () => h(Host) });
};

describe('Tree hydration', () => {
  it('hydrates the server markup without a log and leaves it unchanged, then a click works', async () => {
    const start = { mode: 'single', value: ['index'], expanded: ['src'] } as const;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp(start));
    const serverHtml = container.innerHTML;
    mounted = makeApp(start);
    mounted.mount(container);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    await userEvent.click(pick(container, '[id$="-item-docs"]'));
    expect(container.querySelector('[id$="-item-docs"]')?.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('[id$="-item-docs"]')?.getAttribute('aria-selected')).toBe('true');
  });

  it('hydrates a mixed folder with checkboxes, then a checkbox click selects', async () => {
    const start = {
      mode: 'multiple',
      checkbox: true,
      value: ['main'],
      expanded: ['src', 'app'],
      root: { 'aria-label': 'Files', bubbleSelect: true },
    } as const;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp(start));
    const serverHtml = container.innerHTML;
    mounted = makeApp(start);
    mounted.mount(container);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(container.querySelector('[id$="-item-app"]')?.getAttribute('aria-checked')).toBe('mixed');
    await userEvent.click(pick(container, '[id$="-item-util"] .cck-tree__item-checkbox'));
    expect(container.querySelector('[id$="-item-app"]')?.getAttribute('aria-checked')).toBe('true');
  });
});
