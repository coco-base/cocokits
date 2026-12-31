// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubLayout } from '../../internal/tests/stub-layout';
import { LEVELS, setAt, withLevels, type Expected, type LevelValues } from '../../internal/tests/config-levels';
import { providePopoverConfig, type PopoverConfig } from '../index';
import { mountView, popoverView, settle, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

interface KeyCase {
  readonly key: 'side' | 'align';
  readonly values: LevelValues<string>;
  readonly expected: Expected<string>;
}

/** Each level sets another value than the one below it; `data-side` and `data-align` of the content show the winner. */
const cases: readonly KeyCase[] = [
  {
    key: 'side',
    values: { app: 'top', provider: 'right', instance: 'left' },
    expected: { default: 'bottom', 'app-wide': 'top', 'per-component': 'right', instance: 'left' },
  },
  {
    key: 'align',
    values: { app: 'end', provider: 'start', instance: 'center' },
    expected: { default: 'center', 'app-wide': 'end', 'per-component': 'start', instance: 'center' },
  },
];

describe('Popover config levels (read by the content)', () => {
  describe.each(cases)('$key', ({ key, values, expected }) => {
    it.each(LEVELS)('reads the value of the %s level', async (level) => {
      stubLayout(() => document.querySelector('.cck-popover__trigger'));
      const set = setAt(level, values);
      const contentProps = set.instance === undefined ? {} : { [key]: set.instance };
      mountView(
        withLevels<PopoverConfig>({
          componentKey: 'popover',
          provide: providePopoverConfig,
          app: set.app === undefined ? undefined : { [key]: set.app },
          provider: set.provider === undefined ? undefined : { [key]: set.provider },
          content: popoverView({ rootProps: { open: true }, contentProps }),
        }),
      );
      await settle();
      expect(screen.getByRole('dialog').getAttribute(`data-${key}`)).toBe(expected[level]);
    });
  });

  it('gives a root prop no part in it: the root has no side or align', async () => {
    mountView(popoverView({ rootProps: { open: true, side: 'left' } }));
    await settle();
    expect(screen.getByRole('dialog').getAttribute('data-side')).toBe('bottom');
  });
});
