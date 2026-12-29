// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubTopLayer } from '../../date-picker/tests/fixtures';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { must, nextTask, strict } from './choice-fixtures';
import { dateTimeRows, spinbuttons, type DateTimeRow } from './date-time-fixtures';
import { sources, type Source } from './disabled-while-focused-fixtures';
import { loseFocusUnheard } from './focus-fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  stubTopLayer();
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const tree = ({ control }: DateTimeRow, source: Source, isLocked: boolean): ReactElement => (
  <>
    {strict(
      <fieldset disabled={source === 'fieldset' && isLocked}>
        <FormField label={<Label>When</Label>} {...(source === 'FormField' && { disabled: isLocked })}>
          {control({ onFocus, onBlur, ...(source === 'own prop' && { disabled: isLocked }) }, null)}
        </FormField>
      </fieldset>,
    )}
    <button type="button">after</button>
  </>
);
const group = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-form-field [role="group"]'));
/** Focus events, blur events, touched and `data-focused`. */
const report = (): unknown => [
  onFocus.mock.calls.length,
  onBlur.mock.calls.length,
  group().hasAttribute('data-touched'),
  document.querySelectorAll('[data-focused]').length > 0,
];
/** The control hears of its fieldset from an observer, and it works off an untold leave in the task after that. */
const settle = async (): Promise<void> => {
  for (let task = 0; task < 3; task++) await act(nextTask);
};

/** Focuses a segment, then the window loses the focus: the segment reports its blur and stays the active element. */
async function leaveWindow(row: DateTimeRow, source: Source): Promise<(isLocked: boolean) => Promise<void>> {
  const { rerender } = render(tree(row, source, false));
  act(() => {
    spinbuttons()[0].focus();
  });
  fireEvent.focusOut(spinbuttons()[0], { relatedTarget: null });
  await settle();
  expect(document.activeElement).toBe(spinbuttons()[0]);
  expect(report()).toEqual([1, 0, false, true]);
  return async (isLocked) => {
    rerender(tree(row, source, isLocked));
    await settle();
  };
}

describe.each(dateTimeRows)('a $name in a window that has lost the focus', (row) => {
  it.each(sources)('ends its visit once when its %s disabled it and no event told it', async (source) => {
    const setLocked = await leaveWindow(row, source);
    await setLocked(true);
    act(loseFocusUnheard);
    await settle();
    await setLocked(false);
    expect(report()).toEqual([1, 1, true, false]);

    act(() => {
      spinbuttons()[0].focus();
    });
    await settle();
    expect(report()).toEqual([2, 1, true, true]);
    act(() => {
      screen.getByText('after').focus();
    });
    await settle();
    expect(report()).toEqual([2, 2, true, false]);
  });

  it('goes on with the visit when the segment kept the focus', async () => {
    const setLocked = await leaveWindow(row, 'own prop');
    await setLocked(true);
    await setLocked(false);
    expect(report()).toEqual([1, 0, false, true]);
    act(() => {
      screen.getByText('after').focus();
    });
    await settle();
    expect(report()).toEqual([1, 1, true, false]);
  });
});
