// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type FocusEvent, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../../chip';
import { FormField } from '../../form-field';
import { strict } from '../../internal/tests/choice-fixtures';
import { BlurInCommit } from '../../internal/tests/focus-fixtures';
import { ChipList } from '../index';
import { chipTexts, listRoot, nextFrame, nextTask, removeOf, textbox } from './fixtures';

const onLeave = vi.fn();
/** React also calls `onBlur` for a move inside the list, as with Tab. A leave is a blur to a place outside. */
const onBlur = (event: FocusEvent<HTMLElement>): void => {
  if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
};

beforeEach(() => {
  onLeave.mockClear();
});
afterEach(cleanup);

type Mode = 'items' | 'written';
interface PageProps {
  readonly mode: Mode;
  readonly initial: readonly string[];
  /** Chromium sends the blur of the removed button inside the commit. Firefox and WebKit send none. */
  readonly blursInCommit?: boolean;
}

/** A list that takes every change. A written chip has its value as its key, so the removed chip leaves the document. */
function Page({ mode, initial, blursInCommit = false }: PageProps): ReactElement {
  const [value, setValue] = useState(initial);
  const chips = value.map((entry) => (
    <Chip key={entry} removable>
      {entry}
    </Chip>
  ));
  return (
    <>
      <BlurInCommit when={blursInCommit && value.length < initial.length} />
      <FormField data-testid="field">
        <ChipList aria-label="Tags" value={value} onValueChange={setValue} onBlur={onBlur}>
          {mode === 'written' ? chips : undefined}
        </ChipList>
      </FormField>
      <button type="button">after</button>
    </>
  );
}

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
const facts = (name: string): boolean[] =>
  [listRoot(), screen.getByTestId('field')].map((element) => element.hasAttribute(name));

type Action = 'Backspace' | 'Delete' | 'Enter' | 'click';
async function removeChip(text: string, action: Action): Promise<void> {
  const user = userEvent.setup();
  if (action === 'click') await user.click(removeOf(text));
  else {
    await focusOn(removeOf(text));
    await user.keyboard(`{${action}}`);
  }
  await settle();
}

function expectVisitGoesOn(): void {
  expect(onLeave).not.toHaveBeenCalled();
  expect(facts('data-touched')).toEqual([false, false]);
  expect(facts('data-focused')).toEqual([true, true]);
}
function expectLeftOnce(): void {
  expect(onLeave).toHaveBeenCalledTimes(1);
  expect(facts('data-touched')).toEqual([true, true]);
  expect(facts('data-focused')).toEqual([false, false]);
}

const modes: readonly Mode[] = ['items', 'written'];
/** What the user does, and the element that has the focus after it. */
const removals: readonly { action: Action; from: string; next: string; blursInCommit?: boolean }[] = [
  { action: 'Backspace', from: 'b', next: 'a' },
  { action: 'Backspace', from: 'b', next: 'a', blursInCommit: true },
  { action: 'Delete', from: 'b', next: 'c' },
  { action: 'Delete', from: 'b', next: 'c', blursInCommit: true },
  { action: 'Backspace', from: 'a', next: 'the text box' },
  { action: 'Backspace', from: 'a', next: 'the text box', blursInCommit: true },
  { action: 'Delete', from: 'c', next: 'the text box' },
  { action: 'Delete', from: 'c', next: 'the text box', blursInCommit: true },
  // The text box takes the focus before the chip goes away.
  { action: 'Enter', from: 'b', next: 'the text box' },
  { action: 'click', from: 'b', next: 'the text box' },
];
const table = modes.flatMap((mode) => removals.map((row) => ({ blursInCommit: false, ...row, mode })));

describe('the user removes a chip with the focus on its remove button', () => {
  it.each(table)(
    '$action on $from ($mode, blur in the commit: $blursInCommit): the focus goes to $next, and it is no leave',
    async ({ mode, action, from, next, blursInCommit }) => {
      const initial = ['a', 'b', 'c'];
      render(strict(<Page mode={mode} initial={initial} blursInCommit={blursInCommit} />));
      await removeChip(from, action);
      expect(chipTexts()).toEqual(initial.filter((text) => text !== from));
      expect(document.activeElement).toBe(next === 'the text box' ? textbox() : removeOf(next));
      expectVisitGoesOn();
      await focusOn(screen.getByText('after'));
      expectLeftOnce();
    },
  );

  const last = modes.flatMap((mode) =>
    (['Backspace', 'Delete', 'Enter', 'click'] as const).map((action) => ({ mode, action })),
  );

  it.each(last)('$action on the last chip ($mode): the text box takes the focus', async ({ mode, action }) => {
    render(strict(<Page mode={mode} initial={['a']} />));
    await removeChip('a', action);
    expect(chipTexts()).toEqual([]);
    expect(document.activeElement).toBe(textbox());
    expectVisitGoesOn();
  });

  it.each(last)('$action on the last chip ($mode), nothing takes the focus: one real leave', async (row) => {
    render(strict(<Page mode={row.mode} initial={['a']} />));
    textbox().disabled = true;
    await removeChip('a', row.action);
    expect(chipTexts()).toEqual([]);
    expect(document.activeElement).toBe(document.body);
    expectLeftOnce();
  });
});
