// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { SelectConfigProvider, type SelectConfig } from '../index';
import { active, Dishes, Opt, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  // Testing Library finds the fake clock through a `jest` global; without it user-event hangs.
  Reflect.set(globalThis, 'jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(globalThis, 'jest');
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The levels a Select reads a key from, from the outside in; a missing level sets nothing. */
interface Levels {
  readonly app?: SelectConfig;
  readonly outer?: SelectConfig;
  readonly nearest?: SelectConfig;
  readonly instance?: SelectConfig;
}

function Tree({ levels, children }: { readonly levels: Levels; readonly children: ReactNode }): ReactElement {
  return (
    <ConfigProvider select={levels.app}>
      <SelectConfigProvider {...levels.outer}>
        <SelectConfigProvider {...levels.nearest}>
          <Dishes {...levels.instance}>{children}</Dishes>
        </SelectConfigProvider>
      </SelectConfigProvider>
    </ConfigProvider>
  );
}

/** Whether the type-to-find text is still alive `after` milliseconds after its first letter. */
async function aliveAfter(levels: Levels, after: number): Promise<boolean> {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(
    <Tree levels={levels}>
      <Opt value="a">Apple</Opt>
      <Opt value="b">Banana</Opt>
      <Opt value="c">Berry</Opt>
    </Tree>,
  );
  await user.tab();
  await user.keyboard('{ArrowDown}b');
  expect(active()).toBe('Banana');
  vi.advanceTimersByTime(after);
  await user.keyboard('e');
  // 'be' finds Berry while the text lives; after the pause 'e' alone finds nothing and the highlight stays.
  const alive = active() === 'Berry';
  cleanup();
  return alive;
}

describe('Select typeaheadDebounceInterval, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly pause: number }[] = [
    { name: 'the built-in default', levels: {}, pause: 500 },
    { name: 'the app-wide key', levels: { app: { typeaheadDebounceInterval: 1000 } }, pause: 1000 },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { typeaheadDebounceInterval: 1000 }, nearest: { typeaheadDebounceInterval: 2000 } },
      pause: 2000,
    },
    {
      name: 'the nearest provider over the outer one',
      levels: {
        app: { typeaheadDebounceInterval: 1000 },
        outer: { typeaheadDebounceInterval: 2000 },
        nearest: { typeaheadDebounceInterval: 3000 },
      },
      pause: 3000,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { app: { typeaheadDebounceInterval: 1000 }, outer: { typeaheadDebounceInterval: 2000 }, nearest: {} },
      pause: 2000,
    },
    {
      name: 'the prop of the Select over every provider',
      levels: {
        app: { typeaheadDebounceInterval: 1000 },
        nearest: { typeaheadDebounceInterval: 3000 },
        instance: { typeaheadDebounceInterval: 4000 },
      },
      pause: 4000,
    },
  ];

  for (const row of rows) {
    it(`reads ${row.name}: ${String(row.pause)} ms`, async () => {
      expect(await aliveAfter(row.levels, row.pause - 1)).toBe(true);
      expect(await aliveAfter(row.levels, row.pause)).toBe(false);
    });
  }
});

describe('Select canSelectNullableOptions, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly selected: boolean }[] = [
    { name: 'the built-in default', levels: {}, selected: false },
    { name: 'the app-wide key', levels: { app: { canSelectNullableOptions: true } }, selected: true },
    { name: 'a provider', levels: { nearest: { canSelectNullableOptions: true } }, selected: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { canSelectNullableOptions: true }, nearest: { canSelectNullableOptions: false } },
      selected: false,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { canSelectNullableOptions: true }, nearest: {} },
      selected: true,
    },
    { name: 'the prop of the Select', levels: { instance: { canSelectNullableOptions: true } }, selected: true },
    {
      name: 'the prop of the Select over a provider',
      levels: { nearest: { canSelectNullableOptions: true }, instance: { canSelectNullableOptions: false } },
      selected: false,
    },
  ];

  for (const row of rows) {
    it(`reads ${row.name}: the empty option is ${row.selected ? 'selected' : 'not selected'}`, async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(
        <Tree levels={row.levels}>
          <Opt value={null}>None</Opt>
          <Opt value="Cake">Cake</Opt>
        </Tree>,
      );
      await user.click(trigger());
      const none = await screen.findByRole('option', { name: 'None' });
      expect(none.getAttribute('aria-selected')).toBe(row.selected ? 'true' : 'false');
    });
  }

  it('chooses the null option and reports null when it is allowed, after another value was chosen', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onValueChange = vi.fn();
    render(
      <ConfigProvider select={{ canSelectNullableOptions: true }}>
        <Dishes defaultValue="Cake" onValueChange={onValueChange}>
          <Opt value={null}>None</Opt>
          <Opt value="Cake">Cake</Opt>
        </Dishes>
      </ConfigProvider>,
    );
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: 'None' }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBeNull();
    await user.click(trigger());
    expect((await screen.findByRole('option', { name: 'None' })).getAttribute('aria-selected')).toBe('true');
  });
});
