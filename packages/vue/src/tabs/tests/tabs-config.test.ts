// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { provideTabsConfig, type TabsConfig } from '../index';
import { mountView, tab, tabsView } from './fixtures';

afterEach(cleanup);

/** What each key reads: the selection after an arrow key, and whether a hidden panel keeps its content. */
const readers: Record<keyof TabsConfig, () => Promise<string>> = {
  activationMode: async () => {
    await userEvent.click(tab('Account'));
    await userEvent.keyboard('{ArrowRight}');
    return tab('Password').getAttribute('aria-selected') ?? '';
  },
  unmountOnHide: () => Promise.resolve(String(screen.queryByText('Password panel') !== null)),
};

const cases: readonly KeyCase<unknown>[] = [
  {
    key: 'activationMode',
    values: { app: 'manual', provider: 'automatic', instance: 'manual' },
    expected: { default: 'true', 'app-wide': 'false', 'per-component': 'true', instance: 'false' },
  },
  {
    key: 'unmountOnHide',
    values: { app: false, provider: true, instance: false },
    expected: { default: 'false', 'app-wide': 'true', 'per-component': 'false', instance: 'true' },
  },
];

describe('Tabs config levels', () => {
  describe.each(cases)('$key', ({ key, values, expected }) => {
    it.each(LEVELS)('reads the value of the %s level', async (level) => {
      const set = setAt(level, values);
      const view = tabsView({ root: set.instance === undefined ? {} : { [key]: set.instance } });
      mountView(
        withLevels<TabsConfig>({
          componentKey: 'tabs',
          provide: provideTabsConfig,
          app: set.app === undefined ? undefined : { [key]: set.app },
          provider: set.provider === undefined ? undefined : { [key]: set.provider },
          content: view,
        }),
      );
      expect(await readers[key as keyof TabsConfig]()).toBe(expected[level]);
    });
  });
});
