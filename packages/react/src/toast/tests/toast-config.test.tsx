// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Toast, ToastConfigProvider, type ToastConfig } from '../index';
import { advance, stubPopover, toastElements } from './fixtures';

beforeEach(() => {
  stubPopover();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

/** The levels a key is read from, from the outside in. `provider` is props of `Toast.Provider`, `viewport` of `Toast.Viewport`. */
interface Levels {
  readonly app?: ToastConfig;
  readonly nearest?: ToastConfig;
  readonly provider?: { readonly duration?: number; readonly limit?: number };
  readonly viewport?: { readonly hotkey?: readonly string[]; readonly labels?: ToastConfig['labels'] };
}

function Add(): React.ReactElement {
  const manager = Toast.useToastManager();
  return (
    <button
      type="button"
      onClick={() => {
        manager.add({ description: 'x' });
      }}
    >
      Add
    </button>
  );
}

function Tree({ levels }: { readonly levels: Levels }): React.ReactElement {
  return (
    <ConfigProvider toast={levels.app}>
      <ToastConfigProvider {...levels.nearest}>
        <Toast.Provider {...levels.provider}>
          <Add />
          <Toast.Viewport {...levels.viewport} />
        </Toast.Provider>
      </ToastConfigProvider>
    </ConfigProvider>
  );
}

async function addMany(count: number): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(10);
  }
}
const shown = (): number => toastElements().filter((element) => !element.hasAttribute('data-limited')).length;

describe('Toast config levels', () => {
  const duration: readonly (readonly [string, Levels, number])[] = [
    ['the default', {}, 5000],
    ['the app-wide key', { app: { duration: 3000 } }, 3000],
    ['the nearest provider over the app', { app: { duration: 3000 }, nearest: { duration: 2000 } }, 2000],
    [
      'the Provider prop over both',
      { app: { duration: 3000 }, nearest: { duration: 2000 }, provider: { duration: 1000 } },
      1000,
    ],
  ];
  it.each(duration)('duration from %s', async (_name, levels, expected) => {
    render(<Tree levels={levels} />);
    await addMany(1);
    await advance(expected - 100);
    expect(toastElements()).toHaveLength(1);
    await advance(200);
    await advance(50);
    expect(toastElements()).toHaveLength(0);
  });

  const limit: readonly (readonly [string, Levels, number])[] = [
    ['the default', {}, 3],
    ['the app-wide key', { app: { limit: 2 } }, 2],
    ['the nearest provider', { app: { limit: 2 }, nearest: { limit: 1 } }, 1],
    ['the Provider prop', { app: { limit: 2 }, nearest: { limit: 1 }, provider: { limit: 4 } }, 4],
  ];
  it.each(limit)('limit from %s', async (_name, levels, expected) => {
    render(<Tree levels={{ ...levels, provider: { duration: 0, ...levels.provider } }} />);
    await addMany(5);
    expect(shown()).toBe(expected);
  });

  const hotkey: readonly (readonly [string, Levels, KeyboardEventInit])[] = [
    ['the app-wide key', { app: { hotkey: ['KeyG'] } }, { code: 'KeyG' }],
    ['the nearest provider', { app: { hotkey: ['KeyG'] }, nearest: { hotkey: ['KeyH'] } }, { code: 'KeyH' }],
    ['the Viewport prop', { nearest: { hotkey: ['KeyH'] }, viewport: { hotkey: ['KeyJ'] } }, { code: 'KeyJ' }],
  ];
  it.each(hotkey)('hotkey from %s', async (_name, levels, key) => {
    render(<Tree levels={{ ...levels, provider: { duration: 0 } }} />);
    await addMany(1);
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { ...key, bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(document.querySelector('.cck-toast__viewport'));
  });

  it('labels merge one text at a time over the levels', async () => {
    render(
      <Tree
        levels={{
          app: { labels: { close: 'Dismiss' } },
          nearest: { labels: { viewport: (key) => `Messages ${key}` } },
          provider: { duration: 0 },
        }}
      />,
    );
    await addMany(1);
    expect(document.querySelector('.cck-toast__viewport')?.getAttribute('aria-label')).toBe('Messages F8');
    expect(document.querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Dismiss');
  });

  it('the Viewport labels prop wins over the levels', async () => {
    render(
      <Tree
        levels={{
          app: { labels: { close: 'Dismiss' } },
          viewport: { labels: { close: 'Shut' } },
          provider: { duration: 0 },
        }}
      />,
    );
    await addMany(1);
    expect(document.querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Shut');
  });

  it('types the toast key', () => {
    // @ts-expect-error a wrong key of the toast config
    const wrong: ToastConfig = { durations: 1 };
    expect(wrong).toBeDefined();
  });
});
