// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../../chip';
import { FormField } from '../../form-field';
import { strict } from '../../internal/tests/choice-fixtures';
import { BlurInCommit, loseFocusToPage } from '../../internal/tests/focus-fixtures';
import { ChipList, type ChipListEntry } from '../index';
import { listRoot, nextFrame, nextTask, removeOf, textbox } from './fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(cleanup);

/** What the app shows: the entries, and which of them are disabled. */
interface Entry {
  readonly value: string;
  readonly disabled?: boolean;
}
type Mode = 'items' | 'written';
const modes: readonly Mode[] = ['items', 'written'];

/** Every chip has a content button and, while it is enabled, a remove button. */
const list = (mode: Mode, entries: readonly Entry[]): ReactElement => {
  const value: readonly ChipListEntry[] = entries.map((entry) => ({ ...entry, selected: false }));
  const chips = entries.map((entry, index) => (
    <Chip key={index} selected={false} disabled={entry.disabled} removable={entry.disabled !== true}>
      {entry.value}
    </Chip>
  ));
  return (
    <ChipList aria-label="Tags" value={value} onValueChange={() => undefined} onFocus={onFocus} onBlur={onBlur}>
      {mode === 'written' ? chips : undefined}
    </ChipList>
  );
};
const page = (mode: Mode, entries: readonly Entry[], blursInCommit = false): ReactElement => (
  <>
    <BlurInCommit when={blursInCommit} />
    {strict(<FormField data-testid="field">{list(mode, entries)}</FormField>)}
    <button type="button">after</button>
  </>
);

const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const focusOn = async (element: HTMLElement): Promise<void> => {
  act(() => {
    element.focus();
  });
  await settle();
};
const content = (text: string): HTMLElement => screen.getByRole('button', { name: text });
const facts = (name: string): boolean[] =>
  [listRoot(), screen.getByTestId('field')].map((element) => element.hasAttribute(name));

function expectVisitGoesOn(): void {
  expect(document.activeElement).toBe(textbox());
  expect(onBlur).not.toHaveBeenCalled();
  expect(facts('data-touched')).toEqual([false, false]);
  expect(facts('data-focused')).toEqual([true, true]);
}
function expectLeftOnce(): void {
  expect(document.activeElement).toBe(document.body);
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(facts('data-touched')).toEqual([true, true]);
  expect(facts('data-focused')).toEqual([false, false]);
}

/** Ways the text box cannot take the focus. */
const lockedBoxes = [
  {
    box: 'a disabled text box',
    lock: () => {
      textbox().disabled = true;
    },
  },
  {
    // The browser focuses nothing that is not shown; jsdom has no layout.
    box: 'a text box that the app hides',
    lock: () => {
      textbox().focus = () => undefined;
    },
  },
];

const before: readonly Entry[] = [{ value: 'a' }, { value: 'b' }];
/** The app changes the chip that has the focus, in a list that stays enabled. */
const changes = [
  {
    change: 'the chip is disabled, focus on its remove button',
    find: () => removeOf('b'),
    after: [{ value: 'a' }, { value: 'b', disabled: true }],
  },
  {
    change: 'the chip is removed, focus on its remove button',
    find: () => removeOf('b'),
    after: [{ value: 'a' }],
  },
  { change: 'the chip is removed, focus on its content button', find: () => content('b'), after: [{ value: 'a' }] },
  { change: 'every chip is removed', find: () => removeOf('a'), after: [] },
] satisfies readonly { change: string; find: () => HTMLElement; after: readonly Entry[] }[];
const table = modes.flatMap((mode) =>
  changes.flatMap((row) =>
    // Chromium sends the blur of a removed element inside the commit, Firefox and WebKit send none.
    [true, false].map((blursInCommit) => ({ ...row, mode, blursInCommit })),
  ),
);

describe('the app takes away the focused button of a chip in an enabled list', () => {
  it.each(table)(
    '$change ($mode, blur in the commit: $blursInCommit): the text box takes the focus and the visit goes on',
    async ({ mode, find, after, blursInCommit }) => {
      const { rerender } = render(page(mode, before));
      await focusOn(find());
      rerender(page(mode, after, blursInCommit));
      await settle();
      expectVisitGoesOn();
      await focusOn(screen.getByText('after'));
      expect(onBlur).toHaveBeenCalledTimes(1);
      expect(facts('data-touched')).toEqual([true, true]);
      expect(facts('data-focused')).toEqual([false, false]);
    },
  );

  it.each(table.flatMap((row) => lockedBoxes.map((locked) => ({ ...row, ...locked }))))(
    '$change ($mode, blur in the commit: $blursInCommit), $box: one real leave',
    async ({ mode, find, after, blursInCommit, lock }) => {
      const { rerender } = render(page(mode, before));
      await focusOn(find());
      lock();
      rerender(page(mode, after, blursInCommit));
      await settle();
      expectLeftOnce();
      rerender(page(mode, before));
      await settle();
      expectLeftOnce();
      onFocus.mockClear();
      await focusOn(removeOf('a'));
      expect(onFocus).toHaveBeenCalledTimes(1);
      expect(facts('data-focused')).toEqual([true, true]);
      await focusOn(screen.getByText('after'));
      expect(onBlur).toHaveBeenCalledTimes(2);
      expect(facts('data-focused')).toEqual([false, false]);
    },
  );
});

describe('the app disables the chip whose content button has the focus', () => {
  const after: readonly Entry[] = [{ value: 'a' }, { value: 'b', disabled: true }];

  const table = modes.flatMap((mode) => [true, false].map((blursInCommit) => ({ mode, blursInCommit })));

  it.each(table)('one real leave ($mode, blur in the commit: $blursInCommit)', async ({ mode, blursInCommit }) => {
    const { rerender } = render(page(mode, before));
    await focusOn(content('b'));
    rerender(page(mode, after, blursInCommit));
    if (!blursInCommit) await loseFocusToPage();
    await settle();
    expectLeftOnce();
    rerender(page(mode, before));
    await settle();
    expectLeftOnce();
    onFocus.mockClear();
    await focusOn(content('b'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(facts('data-focused')).toEqual([true, true]);
    await focusOn(screen.getByText('after'));
    expect(onBlur).toHaveBeenCalledTimes(2);
  });
});
