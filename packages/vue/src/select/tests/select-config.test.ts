// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { selectAnatomy } from '@cocokits/machines/select';
import { LEVELS, setAt, withLevels, type KeyCase } from '../../internal/tests/config-levels';
import { provideSelectConfig, type SelectConfig } from '../index';
import { active, gone, item, mountView, record, selectRoot, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const { classes } = selectAnatomy;
const pick = (key: string, value: unknown): SelectConfig | undefined =>
  value === undefined ? undefined : { [key]: value };

/** A pause of 50 ms is over after 150 ms; a pause of 500 or 1000 ms is not. */
const WAIT = 150;

describe('Select typeaheadDebounceInterval levels', () => {
  const values = { app: 50, provider: 1000, instance: 50 };
  // After `s` (Steak) and a wait, `b` finds Burger only when the typed text was emptied; else `sb` matches nothing.
  const expected = { default: 'Steak', 'app-wide': 'Burger', 'per-component': 'Steak', instance: 'Burger' };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  });

  it.each(LEVELS)('reads the pause of the %s level', async (level) => {
    const set = setAt(level, values);
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    mountView(
      withLevels<SelectConfig>({
        componentKey: 'select',
        provide: provideSelectConfig,
        app: pick('typeaheadDebounceInterval', set.app),
        provider: pick('typeaheadDebounceInterval', set.provider),
        content: () => [selectRoot({ ...pick('typeaheadDebounceInterval', set.instance) })],
      }),
    );
    await user.tab();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('s');
    expect(active()).toBe('Steak');
    await vi.advanceTimersByTimeAsync(WAIT);
    await user.keyboard('b');
    expect(active()).toBe(expected[level]);
  });
});

describe('Select canSelectNullableOptions levels', () => {
  const cases: KeyCase<boolean> = {
    key: 'canSelectNullableOptions',
    values: { app: true, provider: false, instance: true },
    expected: { default: 'cleared', 'app-wide': 'None', 'per-component': 'cleared', instance: 'None' },
  };

  it.each(LEVELS)('reads the value of the %s level', async (level) => {
    const set = setAt(level, cases.values);
    const user = userEvent.setup();
    const recorded = record();
    const model = ref<string | null>('Cake');
    mountView(
      withLevels<SelectConfig>({
        componentKey: 'select',
        provide: provideSelectConfig,
        app: pick(cases.key, set.app),
        provider: pick(cases.key, set.provider),
        content: () => [
          selectRoot(
            {
              modelValue: model.value,
              'onUpdate:modelValue': (value: string | null) => {
                model.value = value;
                recorded.values.push(value);
              },
              ...pick(cases.key, set.instance),
            },
            { items: () => [item(null, 'None'), item('Cake')], value: { placeholder: 'Choose' } },
          ),
        ],
      }),
    );
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: 'None' }));
    await gone();
    await settle();
    expect(recorded.values).toEqual([null]);
    const root = trigger().closest(`.${classes.root}`);
    const shown = trigger().querySelector(`.${classes.value}`)?.textContent.trim();
    expect(root?.hasAttribute('data-placeholder-shown') ? 'cleared' : shown).toBe(cases.expected[level]);
  });
});
