// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Dialog, DialogConfigProvider, type DialogConfig } from '../index';
import { button, nextFrame, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

/** The levels the Root reads a key from, from the outside in. `instance` is the props of `Dialog.Root`. */
interface Levels {
  readonly app?: DialogConfig;
  readonly outer?: DialogConfig;
  readonly nearest?: DialogConfig;
  readonly instance?: DialogConfig;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <StrictMode>
      <ConfigProvider dialog={levels.app}>
        <DialogConfigProvider {...levels.outer}>
          <DialogConfigProvider {...levels.nearest}>
            <button>before</button>
            <Dialog.Root {...levels.instance}>
              <Dialog.Trigger>Open</Dialog.Trigger>
              <Dialog.Content aria-label="Settings">
                <Dialog.Header>
                  <Dialog.Title>Settings</Dialog.Title>
                  <Dialog.Close aria-label="Close dialog">x</Dialog.Close>
                </Dialog.Header>
                <Dialog.Body>
                  <input aria-label="Name" />
                  <input aria-label="Email" />
                </Dialog.Body>
              </Dialog.Content>
            </Dialog.Root>
          </DialogConfigProvider>
        </DialogConfigProvider>
      </ConfigProvider>
    </StrictMode>
  );
}

const dialogElement = (): HTMLDialogElement => {
  const element = document.querySelector('dialog');
  if (!element) throw new Error('no dialog');
  return element;
};
const stillOpen = (): boolean => document.querySelector('dialog')?.hasAttribute('open') ?? false;

/** What a test reads after it opened the dialog and, where the key needs it, acted. */
interface Key<K extends keyof DialogConfig> {
  readonly key: K;
  /** Two values that give two different observations; `y` is also set over `x`. */
  readonly x: NonNullable<DialogConfig[K]>;
  readonly y: NonNullable<DialogConfig[K]>;
  /** The observation of each value, and of no value at all. */
  readonly seen: { readonly builtIn: unknown; readonly x: unknown; readonly y: unknown };
  readonly observe: () => Promise<unknown>;
}

const sizeKey = <K extends 'width' | 'height' | 'minWidth' | 'minHeight' | 'maxWidth' | 'maxHeight'>(
  key: K,
): Key<K> => ({
  key,
  x: 480,
  y: '40rem',
  seen: { builtIn: '', x: '480px', y: '40rem' },
  observe: async () => Promise.resolve(dialogElement().style[key]),
});

const escape = async (): Promise<boolean> => {
  await userEvent.keyboard('{Escape}');
  await act(nextFrame);
  return stillOpen();
};

const keys: readonly Key<keyof DialogConfig>[] = [
  {
    key: 'modal',
    x: false,
    y: true,
    seen: { builtIn: true, x: false, y: true },
    observe: async () => Promise.resolve(dialogElement().hasAttribute('data-modal')),
  },
  { key: 'disableClose', x: true, y: false, seen: { builtIn: false, x: true, y: false }, observe: escape },
  {
    key: 'closePredicate',
    x: () => false,
    y: () => true,
    seen: { builtIn: false, x: true, y: false },
    observe: escape,
  },
  {
    key: 'closeOnNavigation',
    x: false,
    y: true,
    seen: { builtIn: false, x: true, y: false },
    observe: async () => {
      act(() => {
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await act(nextFrame);
      return stillOpen();
    },
  },
  {
    key: 'role',
    x: 'alertdialog',
    y: 'dialog',
    seen: { builtIn: null, x: 'alertdialog', y: null },
    observe: async () => Promise.resolve(dialogElement().getAttribute('role')),
  },
  {
    key: 'autoFocus',
    x: 'dialog',
    y: '[aria-label="Email"]',
    seen: { builtIn: 'Close dialog', x: 'DIALOG', y: 'Email' },
    observe: async () => {
      await act(nextFrame);
      const focused = document.activeElement;
      return focused === dialogElement() ? 'DIALOG' : focused?.getAttribute('aria-label');
    },
  },
  {
    key: 'restoreFocus',
    x: false,
    y: true,
    seen: { builtIn: true, x: false, y: true },
    observe: async () => {
      await userEvent.click(button('Close dialog'));
      await act(nextFrame);
      return document.activeElement === button('Open');
    },
  },
  sizeKey('width'),
  sizeKey('height'),
  sizeKey('minWidth'),
  sizeKey('minHeight'),
  sizeKey('maxWidth'),
  sizeKey('maxHeight'),
];

/** Mounts the tree, opens the dialog and reads the observation of the key. */
async function read(levels: Levels, key: Key<keyof DialogConfig>): Promise<unknown> {
  render(<Tree levels={levels} />);
  await userEvent.click(button('Open'));
  await act(nextFrame);
  const seen = await key.observe();
  cleanup();
  document.body.innerHTML = '';
  return seen;
}

describe.each(keys)('Dialog $key, read by the Root, from each level', (entry) => {
  const { key, x, y, seen } = entry;
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly sees: unknown }[] = [
    { name: 'the built-in value', levels: {}, sees: seen.builtIn },
    { name: 'the app-wide key', levels: { app: { [key]: x } }, sees: seen.x },
    { name: 'a provider', levels: { nearest: { [key]: x } }, sees: seen.x },
    { name: 'a provider over the app-wide key', levels: { app: { [key]: x }, nearest: { [key]: y } }, sees: seen.y },
    {
      name: 'the nearest provider over the outer one',
      levels: { outer: { [key]: x }, nearest: { [key]: y } },
      sees: seen.y,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { [key]: x }, nearest: {} },
      sees: seen.x,
    },
    {
      name: 'the prop of the Root over a provider',
      levels: { nearest: { [key]: y }, instance: { [key]: x } },
      sees: seen.x,
    },
  ];
  for (const row of rows) {
    it(`reads ${row.name}`, async () => {
      expect(await read(row.levels, entry)).toEqual(row.sees);
    });
  }
});
