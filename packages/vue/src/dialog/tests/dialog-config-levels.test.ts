// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { provideDialogConfig, type DialogConfig } from '../index';
import { button, dialog, dialogView, mountView, open, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

/** Whether the dialog is still open, as text. */
const state = (): string => (dialog() === null ? 'closed' : 'open');
const keep = (): boolean => false;
const allow = (): boolean => true;

/** What each key reads after the dialog opened; some keys act first (a close, a key, a navigation). */
const readers: Record<string, () => Promise<string>> = {
  modal: () => Promise.resolve(String(dialog()?.hasAttribute('data-modal'))),
  disableClose: async () => {
    await userEvent.keyboard('{Escape}');
    await settle();
    return state();
  },
  closePredicate: async () => {
    await userEvent.click(button('Cancel'));
    await settle();
    return state();
  },
  closeOnNavigation: async () => {
    window.dispatchEvent(new PopStateEvent('popstate'));
    await settle();
    return state();
  },
  role: () => Promise.resolve(String(document.querySelector('dialog')?.getAttribute('role'))),
  autoFocus: () => Promise.resolve(String(dialog()?.hasAttribute('autofocus'))),
  restoreFocus: async () => {
    await userEvent.click(button('Cancel'));
    await settle();
    return String(document.activeElement === trigger());
  },
  width: () => Promise.resolve(dialog()?.style.width ?? ''),
  height: () => Promise.resolve(dialog()?.style.height ?? ''),
  minWidth: () => Promise.resolve(dialog()?.style.minWidth ?? ''),
  minHeight: () => Promise.resolve(dialog()?.style.minHeight ?? ''),
  maxWidth: () => Promise.resolve(dialog()?.style.maxWidth ?? ''),
  maxHeight: () => Promise.resolve(dialog()?.style.maxHeight ?? ''),
};

const size = (key: string): KeyCase<unknown> => ({
  key,
  values: { app: 100, provider: 200, instance: 300 },
  expected: { default: '', 'app-wide': '100px', 'per-component': '200px', instance: '300px' },
});

const cases: readonly KeyCase<unknown>[] = [
  {
    key: 'modal',
    values: { app: false, provider: true, instance: false },
    expected: { default: 'true', 'app-wide': 'false', 'per-component': 'true', instance: 'false' },
  },
  {
    key: 'disableClose',
    values: { app: true, provider: false, instance: true },
    expected: { default: 'closed', 'app-wide': 'open', 'per-component': 'closed', instance: 'open' },
  },
  {
    key: 'closePredicate',
    values: { app: keep, provider: allow, instance: keep },
    expected: { default: 'closed', 'app-wide': 'open', 'per-component': 'closed', instance: 'open' },
  },
  {
    key: 'closeOnNavigation',
    values: { app: false, provider: true, instance: false },
    expected: { default: 'closed', 'app-wide': 'open', 'per-component': 'closed', instance: 'open' },
  },
  {
    key: 'role',
    values: { app: 'alertdialog', provider: 'dialog', instance: 'alertdialog' },
    expected: { default: 'null', 'app-wide': 'alertdialog', 'per-component': 'null', instance: 'alertdialog' },
  },
  {
    key: 'autoFocus',
    values: { app: 'dialog', provider: 'first-tabbable', instance: 'dialog' },
    expected: { default: 'false', 'app-wide': 'true', 'per-component': 'false', instance: 'true' },
  },
  {
    key: 'restoreFocus',
    values: { app: false, provider: true, instance: false },
    expected: { default: 'true', 'app-wide': 'false', 'per-component': 'true', instance: 'false' },
  },
  ...['width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight'].map(size),
];

describe('Dialog config levels (read by the root)', () => {
  describe.each(cases)('$key', ({ key, values, expected }) => {
    it.each(LEVELS)('reads the value of the %s level', async (level) => {
      const set = setAt(level, values);
      const pick = (value: unknown): DialogConfig | undefined => (value === undefined ? undefined : { [key]: value });
      mountView(
        withLevels<DialogConfig>({
          componentKey: 'dialog',
          provide: provideDialogConfig,
          app: pick(set.app),
          provider: pick(set.provider),
          content: dialogView({ rootProps: { ...pick(set.instance) } }),
        }),
      );
      await open();
      expect(await readers[key]()).toBe(expected[level]);
    });
  });

  it('keeps the other built-in defaults when a provider sets one key', async () => {
    mountView(
      withLevels<DialogConfig>({
        componentKey: 'dialog',
        provide: provideDialogConfig,
        provider: { disableClose: true },
        content: dialogView({}),
      }),
    );
    await open();
    expect(dialog()?.hasAttribute('data-modal')).toBe(true);
    expect(document.activeElement?.textContent).toBe('First');
  });
});
