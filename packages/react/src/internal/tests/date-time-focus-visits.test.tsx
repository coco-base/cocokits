// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frames, stubTopLayer } from '../../date-picker/tests/fixtures';
import { must, strict } from './choice-fixtures';
import { dateTimeRows, spinbuttons, type ControlElement, type DateTimeRow } from './date-time-fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();

beforeEach(() => {
  stubTopLayer();
  Element.prototype.scrollIntoView = vi.fn();
  onFocus.mockClear();
  onBlur.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const pickerRows = dateTimeRows.filter(({ name }) => name.endsWith('Picker'));
const trigger = (): HTMLElement => must(document.querySelector<HTMLElement>('[class*="-picker__trigger"]'));
const popup = (): Element | null => document.querySelector('[class*="-picker__content"]');
const after = (): HTMLElement => screen.getByText('After');

/** Renders the empty control before a button that is outside it. */
function setup({ control }: DateTimeRow): { readonly user: UserEvent; readonly element: () => ControlElement } {
  const ref = createRef<ControlElement>();
  render(
    strict(
      <>
        {control({ onFocus, onBlur }, ref)}
        <button type="button">After</button>
      </>,
    ),
  );
  return { user: userEvent.setup(), element: () => must(ref.current) };
}
const expectVisits = (starts: number, ends: number): void => {
  expect(onFocus).toHaveBeenCalledTimes(starts);
  expect(onBlur).toHaveBeenCalledTimes(ends);
};

describe('onFocus and onBlur of a date or time control', () => {
  it.each(dateTimeRows)('$name: Tab into the control reports the focus event once', async (row) => {
    const { user } = setup(row);
    await user.tab();
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expectVisits(1, 0);
    expect(onFocus.mock.calls[0][0]).toMatchObject({ type: 'focus', nativeEvent: expect.any(FocusEvent) as unknown });
  });

  it.each(dateTimeRows)('$name: a move between two segments reports nothing', async (row) => {
    const { user } = setup(row);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(spinbuttons()[1]);
    await user.keyboard('{ArrowLeft}');
    expectVisits(1, 0);
  });

  it.each(pickerRows)('$name: a move to the trigger reports nothing', async (row) => {
    const { user } = setup(row);
    await user.click(must(spinbuttons().at(-1)));
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expectVisits(1, 0);
  });

  it.each(dateTimeRows)('$name: Tab out reports one blur, and the control is touched', async (row) => {
    const { user, element } = setup(row);
    await user.click(must(spinbuttons().at(-1)));
    if (row.name.endsWith('Picker')) await user.tab();
    expect(element().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(document.activeElement).toBe(after());
    expectVisits(1, 1);
    expect(onBlur.mock.calls[0][0]).toMatchObject({ type: 'blur', nativeEvent: expect.any(FocusEvent) as unknown });
    expect(element().hasAttribute('data-touched')).toBe(true);
  });

  it.each(pickerRows)('$name: opening the popup and closing it with Escape reports nothing', async (row) => {
    const { user } = setup(row);
    await user.click(trigger());
    await frames();
    expect(popup()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expectVisits(1, 0);
  });

  it.each(pickerRows)('$name: a popup that closes with the focus elsewhere reports one blur', async (row) => {
    const { user } = setup(row);
    await user.click(trigger());
    await frames();
    await user.click(after());
    await frames();
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(after());
    expectVisits(1, 1);
  });

  it.each(dateTimeRows)('$name: focus() from code reports the focus once', (row) => {
    const { element } = setup(row);
    act(() => {
      element().focus();
    });
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expectVisits(1, 0);
  });
});
