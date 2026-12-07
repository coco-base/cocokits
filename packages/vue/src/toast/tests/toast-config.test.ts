// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { provideConfig } from '@cocokits/vue-core';
import { providing } from '../../internal/tests/config-levels';
import { provideToastConfig, ToastProvider, ToastViewport, type ToastConfig } from '../index';
import {
  flush,
  managerProbe,
  mountView,
  resetToastBrowser,
  roots,
  stubToastBrowser,
  viewportElement,
  type Handle,
} from './fixtures';

beforeEach(() => {
  stubToastBrowser();
  vi.useFakeTimers();
});
afterEach(resetToastBrowser);

interface Levels<V> {
  readonly app: V;
  readonly provider: V;
  readonly instance: V;
}
type Level = 'default' | 'app-wide' | 'per-component' | 'instance';
const LEVELS: readonly Level[] = ['default', 'app-wide', 'per-component', 'instance'];

/** The value each level sets: every level below it sets its own too. */
function at<V>(level: Level, values: Levels<V>): { app?: V; provider?: V; instance?: V } {
  if (level === 'default') return {};
  if (level === 'app-wide') return { app: values.app };
  if (level === 'per-component') return { app: values.app, provider: values.provider };
  return values;
}

async function start(
  set: { app?: ToastConfig; provider?: ToastConfig },
  providerProps: Record<string, unknown>,
  viewportProps: Record<string, unknown>,
): Promise<Handle> {
  const handle = {} as Handle;
  const inner = () => [h(ToastProvider, providerProps, () => [managerProbe(handle), h(ToastViewport, viewportProps)])];
  const providerConfig = set.provider ?? {};
  const withProvider = set.provider
    ? () => [
        providing(() => {
          provideToastConfig(providerConfig);
        }, inner),
      ]
    : inner;
  mountView(
    set.app
      ? () => [
          providing(() => {
            provideConfig({ toast: set.app });
          }, withProvider),
        ]
      : withProvider,
  );
  await flush(20);
  return handle;
}

describe('Toast config levels', () => {
  const durations: Levels<number> = { app: 1000, provider: 2000, instance: 3000 };
  const expectedDuration: Record<Level, number> = {
    default: 5000,
    'app-wide': 1000,
    'per-component': 2000,
    instance: 3000,
  };
  it.each(LEVELS)('duration at the %s level is the nearest value', async (level) => {
    const set = at(level, durations);
    const handle = await start(
      {
        app: set.app === undefined ? undefined : { duration: set.app },
        provider: set.provider === undefined ? undefined : { duration: set.provider },
      },
      set.instance === undefined ? {} : { duration: set.instance },
      {},
    );
    handle.manager.add({ id: 'a', description: 'x' });
    await flush(expectedDuration[level] - 100);
    expect(roots()).toHaveLength(1);
    await flush(200);
    expect(roots()).toHaveLength(0);
  });

  const limits: Levels<number> = { app: 1, provider: 2, instance: 4 };
  const expectedLimit: Record<Level, number> = { default: 3, 'app-wide': 1, 'per-component': 2, instance: 4 };
  it.each(LEVELS)('limit at the %s level counts the shown toasts', async (level) => {
    const set = at(level, limits);
    const handle = await start(
      {
        app: set.app === undefined ? undefined : { limit: set.app },
        provider: set.provider === undefined ? undefined : { limit: set.provider },
      },
      set.instance === undefined ? {} : { limit: set.instance },
      {},
    );
    for (const id of ['1', '2', '3', '4', '5']) handle.manager.add({ id, description: id, duration: 0 });
    await flush(20);
    expect(roots().filter((root) => !root.hasAttribute('data-limited'))).toHaveLength(expectedLimit[level]);
  });

  const hotkeys: Levels<readonly string[]> = { app: ['F7'], provider: ['F9'], instance: ['F10'] };
  const expectedHotkey: Record<Level, string> = {
    default: 'F8',
    'app-wide': 'F7',
    'per-component': 'F9',
    instance: 'F10',
  };
  it.each(LEVELS)('hotkey at the %s level moves focus, and names the viewport', async (level) => {
    const set = at(level, hotkeys);
    const handle = await start(
      {
        app: set.app === undefined ? undefined : { hotkey: set.app },
        provider: set.provider === undefined ? undefined : { hotkey: set.provider },
      },
      {},
      set.instance === undefined ? {} : { hotkey: set.instance },
    );
    handle.manager.add({ id: 'a', description: 'x', duration: 0 });
    await flush(20);
    const key = expectedHotkey[level];
    expect(viewportElement().getAttribute('aria-label')).toBe(`Notifications (${key})`);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code: 'F1', bubbles: true, cancelable: true }));
    expect(document.activeElement).not.toBe(viewportElement());
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(viewportElement());
  });

  const closes: Levels<string> = { app: 'App close', provider: 'Provider close', instance: 'Instance close' };
  const expectedClose: Record<Level, string> = {
    default: 'Close',
    'app-wide': 'App close',
    'per-component': 'Provider close',
    instance: 'Instance close',
  };
  it.each(LEVELS)('labels.close at the %s level names the close button', async (level) => {
    const set = at(level, closes);
    const handle = await start(
      {
        app: set.app === undefined ? undefined : { labels: { close: set.app } },
        provider: set.provider === undefined ? undefined : { labels: { close: set.provider } },
      },
      {},
      set.instance === undefined ? {} : { labels: { close: set.instance } },
    );
    handle.manager.add({ id: 'a', description: 'x', duration: 0 });
    await flush(20);
    expect(roots()[0].querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe(expectedClose[level]);
  });

  it('merges labels one text at a time and turns the hotkey off with []', async () => {
    const handle = await start(
      { app: { labels: { close: 'Shut' } } },
      {},
      { labels: { viewport: (key: string) => `Messages ${key}` }, hotkey: [] },
    );
    handle.manager.add({ id: 'a', description: 'x', duration: 0 });
    await flush(20);
    expect(roots()[0].querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Shut');
    expect(viewportElement().getAttribute('aria-label')).toBe('Messages ');
    const event = new KeyboardEvent('keydown', { key: 'F8', code: 'F8', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

// A wrong key of the `toast` config is a type error (checked by the compiler, never called).
export function wrongKey(): void {
  provideConfig({
    // @ts-expect-error `delay` is not a key of the Toast config
    toast: { delay: 1 },
  });
}
