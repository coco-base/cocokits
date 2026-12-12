// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { provideTableConfig, type TableConfig } from '../index';
import { mountView, must, sortFacts, tableView } from './fixtures';

afterEach(cleanup);

/** What each key reads from the DOM. */
const readers: Record<Exclude<keyof TableConfig, 'matchers' | 'comparators'>, () => Promise<string>> = {
  sortStart: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    return sortFacts()[0] ?? '';
  },
  sortDisableClear: async () => {
    const name = screen.getByRole('button', { name: 'Name' });
    await userEvent.click(name);
    await userEvent.click(name);
    await userEvent.click(name);
    return sortFacts()[0] ?? '';
  },
  labels: () => Promise.resolve(must('.cck-table__expand-trigger').getAttribute('aria-label') ?? ''),
  rowConfig: () => Promise.resolve(must('.cck-table__row').getAttribute('aria-description') ?? ''),
};

const cases: readonly KeyCase<unknown>[] = [
  {
    key: 'sortStart',
    values: { app: 'descending', provider: 'ascending', instance: 'descending' },
    expected: {
      default: 'ascending/ascending',
      'app-wide': 'descending/descending',
      'per-component': 'ascending/ascending',
      instance: 'descending/descending',
    },
  },
  {
    key: 'sortDisableClear',
    values: { app: true, provider: false, instance: true },
    expected: {
      default: 'null/null',
      'app-wide': 'ascending/ascending',
      'per-component': 'null/null',
      instance: 'ascending/ascending',
    },
  },
  {
    key: 'labels',
    values: {
      app: { expandTrigger: 'App' },
      provider: { expandTrigger: 'Provider' },
      instance: { expandTrigger: 'Own' },
    },
    expected: { default: 'Toggle details', 'app-wide': 'App', 'per-component': 'Provider', instance: 'Own' },
  },
  {
    key: 'rowConfig',
    values: {
      app: () => ({ description: 'app' }),
      provider: () => ({ description: 'provider' }),
      instance: () => ({ description: 'own' }),
    },
    expected: { default: '', 'app-wide': 'app', 'per-component': 'provider', instance: 'own' },
  },
];

describe('Table config levels', () => {
  describe.each(cases)('$key', ({ key, values, expected }) => {
    it.each(LEVELS)('reads the value of the %s level', async (level) => {
      const set = setAt(level, values);
      mountView(
        withLevels<TableConfig>({
          componentKey: 'table',
          provide: provideTableConfig,
          app: set.app === undefined ? undefined : { [key]: set.app },
          provider: set.provider === undefined ? undefined : { [key]: set.provider },
          content: tableView({ root: set.instance === undefined ? {} : { [key]: set.instance } }),
        }),
      );
      expect(await readers[key as keyof typeof readers]()).toBe(expected[level]);
    });
  });
});
