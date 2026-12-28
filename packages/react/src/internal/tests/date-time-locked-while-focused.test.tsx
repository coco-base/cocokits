// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { content, frames, stubTopLayer } from '../../date-picker/tests/fixtures';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { TimePicker, type TimePickerRootProps } from '../../time-picker';
import { must, nextTask, strict } from './choice-fixtures';
import { sources, type Source } from './disabled-while-focused-fixtures';
import {
  dateTimeRows,
  shown,
  spinbuttons,
  type ControlProps,
  type ControlValue,
  type DateTimeRow,
} from './date-time-fixtures';
import { blurToPage, BlurInCommit, loseFocusToPage } from './focus-fixtures';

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

type Lock = 'disabled' | 'readOnly';
type Row = Pick<DateTimeRow, 'name' | 'control'> & { readonly source: Source; readonly props?: ControlProps };

const rows: readonly (DateTimeRow & { readonly source: Source })[] = dateTimeRows.flatMap((row) =>
  sources.map((source) => ({ ...row, source })),
);
/** The controls with a trigger. */
const pickerRows = rows.filter(({ name }) => name.endsWith('Picker'));

/** The control in a FormField in a fieldset, locked by one of them or by its own prop. */
const tree = ({ control, source, props }: Row, isLocked: boolean, lock: Lock = 'disabled'): ReactElement => (
  <>
    {strict(
      <fieldset disabled={source === 'fieldset' && isLocked}>
        <FormField label={<Label>When</Label>} {...(source === 'FormField' && { [lock]: isLocked })}>
          {control({ onFocus, onBlur, ...props, ...(source === 'own prop' && { [lock]: isLocked }) }, null)}
        </FormField>
      </fieldset>,
    )}
    <button type="button">after</button>
  </>
);

const trigger = (): HTMLElement => must(document.querySelector<HTMLElement>('[class*="-picker__trigger"]'));
const group = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-form-field [role="group"]'));
const marks = (): number => document.querySelectorAll('[data-focused]').length;
const isTouched = (): boolean => group().hasAttribute('data-touched');
const focusOn = (target: HTMLElement): void => {
  act(() => {
    target.focus();
  });
};
/** The control hears of its fieldset from a mutation observer. */
const settle = (): Promise<void> => act(nextTask);

/** A value whose first segment has one digit, so one Delete empties it. */
const oneDigit = ({ name }: Row): ControlValue => {
  const start = new Date(2026, 0, 5, 9, 30);
  return name === 'DateRangePicker' ? { start, end: new Date(2026, 0, 12) } : start;
};

interface View {
  readonly setLocked: (isLocked: boolean) => Promise<void>;
}
/** Renders the row with the focus on the target. */
function setup(row: Row, target: () => HTMLElement = () => spinbuttons()[0], lock?: Lock): View {
  const { rerender } = render(tree(row, false, lock));
  focusOn(target());
  expect(onFocus).toHaveBeenCalledOnce();
  return {
    setLocked: async (isLocked) => {
      rerender(tree(row, isLocked, lock));
      await settle();
    },
  };
}
const expectLeftOnce = (): void => {
  expect(onBlur).toHaveBeenCalledOnce();
  expect(isTouched()).toBe(true);
  expect(marks()).toBe(0);
};

describe('a date or time control that is disabled while it has the focus', () => {
  it.each(rows)('$name, $source: reports one blur, is touched and shows no focus', async (row) => {
    const { setLocked } = setup(row);
    expect(marks()).toBeGreaterThan(0);
    await setLocked(true);
    // Disabled, but the browser has not taken the focus yet.
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    await loseFocusToPage();
    expectLeftOnce();
    await setLocked(false);
    expectLeftOnce();
    focusOn(spinbuttons()[0]);
    expect(onFocus).toHaveBeenCalledTimes(2);
    expect(marks()).toBeGreaterThan(0);
  });

  it.each(rows)('$name, $source: the visit goes on when it is enabled before the focus is lost', async (row) => {
    const { setLocked } = setup(row);
    await setLocked(true);
    await setLocked(false);
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expect(onBlur).not.toHaveBeenCalled();
    expect(isTouched()).toBe(false);
    expect(marks()).toBeGreaterThan(0);
    focusOn(screen.getByText('after'));
    await settle();
    expectLeftOnce();
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it.each(rows)('$name, $source: shows no focus when it is enabled after the focus was lost', async (row) => {
    const { setLocked } = setup(row);
    act(blurToPage);
    await setLocked(true);
    await setLocked(false);
    expectLeftOnce();
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it.each(dateTimeRows)('$name: keeps no focus after a fieldset that is disabled for one tick', async (row) => {
    setup({ ...row, source: 'fieldset' });
    const fieldset = must(document.querySelector('fieldset'));
    await act(async () => {
      fieldset.disabled = true;
      blurToPage();
      fieldset.disabled = false;
      await nextTask();
    });
    expectLeftOnce();
  });

  it.each(rows.filter(({ source }) => source !== 'fieldset'))(
    '$name, $source: a read-only lock keeps the focus and reports nothing',
    async (row) => {
      const { setLocked } = setup(row, undefined, 'readOnly');
      for (const isLocked of [true, false]) {
        await setLocked(isLocked);
        expect(document.activeElement).toBe(spinbuttons()[0]);
        expect(onBlur).not.toHaveBeenCalled();
        expect(isTouched()).toBe(false);
        expect(marks()).toBeGreaterThan(0);
      }
    },
  );

  it.each(rows)('$name, $source: the lock clears a half-typed segment', async (row) => {
    const { setLocked } = setup({ ...row, props: { defaultValue: oneDigit(row) } });
    const before = shown();
    await userEvent.setup().keyboard('{Delete}');
    expect(shown()).not.toEqual(before);
    await setLocked(true);
    await loseFocusToPage();
    expect(shown()).toEqual(before);
    expectLeftOnce();
  });

  it.each(rows.filter(({ name }) => name === 'DateRangePicker'))(
    '$name, $source: the lock shows the value again in place of the typed range',
    async (row) => {
      const onValueChange = vi.fn();
      const { setLocked } = setup({ ...row, props: { defaultValue: oneDigit(row), onValueChange } });
      const before = shown();
      // One side without a date is no range, so the picker keeps its value.
      await userEvent.setup().keyboard('{Delete}{ArrowRight}{Delete}{ArrowRight}{Delete>4/}');
      expect(shown().slice(0, 3)).toEqual(['mm', 'dd', 'yyyy']);
      expect(onValueChange).not.toHaveBeenCalled();
      await setLocked(true);
      await loseFocusToPage();
      expect(shown()).toEqual(before);
      expectLeftOnce();
    },
  );

  it.each(pickerRows)('$name, $source: with the focus on the trigger', async (row) => {
    const { setLocked } = setup(row, trigger);
    await setLocked(true);
    expect(onBlur).not.toHaveBeenCalled();
    await loseFocusToPage();
    expectLeftOnce();
    await setLocked(false);
    expectLeftOnce();
    focusOn(trigger());
    expect(onFocus).toHaveBeenCalledTimes(2);
  });
});

describe('a blur that the browser sends inside the commit', () => {
  // React gives the focus back after a commit that leaves the element focusable. A segment stays so in the commit that
  // disables a fieldset, as the control hears of it later.
  const segmentRows = rows.filter(({ source }) => source !== 'fieldset');
  const targets = [
    { from: 'a segment', find: () => spinbuttons()[0] },
    { from: 'the trigger', find: trigger },
  ];
  const table = targets.flatMap((target) =>
    (target.from === 'a segment' ? segmentRows : pickerRows).map((row) => ({ ...row, ...target })),
  );
  const ui = (row: Row, isLocked: boolean): ReactElement => (
    <>
      {tree(row, isLocked)}
      <BlurInCommit when={isLocked} />
    </>
  );

  it.each(table)('$name, $source: is reported once, after the commit, from $from', async ({ find, ...row }) => {
    const { rerender } = render(ui(row, false));
    focusOn(find());
    rerender(ui(row, true));
    expect(document.activeElement).toBe(document.body);
    await settle();
    expectLeftOnce();
    rerender(ui(row, false));
    await settle();
    expectLeftOnce();
    focusOn(find());
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  it.each(table)(
    '$name, $source: is reported once when enabled again at once, from $from',
    async ({ find, ...row }) => {
      const { rerender } = render(ui(row, false));
      focusOn(find());
      rerender(ui(row, true));
      rerender(ui(row, false));
      await settle();
      expectLeftOnce();
    },
  );

  it.each(table)('$name, $source: is no blur when the focus is back at once, from $from', async ({ find, ...row }) => {
    const { rerender } = render(ui(row, false));
    focusOn(find());
    const before = marks();
    rerender(ui(row, true));
    rerender(ui(row, false));
    focusOn(find());
    await settle();
    expect(onBlur).not.toHaveBeenCalled();
    expect(isTouched()).toBe(false);
    expect(marks()).toBe(before);
    expect(onFocus).toHaveBeenCalledOnce();
    focusOn(screen.getByText('after'));
    await settle();
    expectLeftOnce();
  });

  it('is no blur for a removed segment, and the next visit reports its focus', async () => {
    const view = (granularity: TimePickerRootProps['granularity']): ReactElement =>
      strict(
        <div className="cck-form-field">
          <BlurInCommit when={granularity === 'minute'} />
          <TimePicker.Root aria-label="When" locale="en-US" {...{ granularity, onFocus, onBlur }} />
        </div>,
      );
    const { rerender } = render(view('second'));
    focusOn(spinbuttons()[2]);
    expect(marks()).toBeGreaterThan(0);
    rerender(view('minute'));
    await settle();
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    expect(isTouched()).toBe(false);
    focusOn(spinbuttons()[0]);
    expect(onFocus).toHaveBeenCalledTimes(2);
  });
});

describe('an open popup of a control that is disabled', () => {
  it.each(sources)('TimePicker, %s: the list closes without a report, and one blur', async (source) => {
    const onOpenChange = vi.fn();
    const row: Row = {
      name: 'TimePicker',
      source,
      control: (props) => (
        <TimePicker.Root aria-label="When" locale="en-US" {...(props as object)} onOpenChange={onOpenChange} />
      ),
    };
    const { setLocked } = setup(row, trigger);
    await userEvent.setup().keyboard('{Enter}');
    expect(screen.queryByRole('listbox')).not.toBeNull();
    onOpenChange.mockClear();
    await setLocked(true);
    await loseFocusToPage();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    expectLeftOnce();
  });
  const calendars = [
    { name: 'DatePicker', Root: DatePicker.Root },
    { name: 'DateRangePicker', Root: DateRangePicker.Root },
  ].flatMap((calendar) => sources.map((source) => ({ ...calendar, source })));

  it.each(calendars)(
    '$name, $source: the calendar closes without a report, and one blur',
    async ({ name, source, Root }) => {
      const onOpenChange = vi.fn();
      const row: Row = {
        name,
        source,
        control: (props) => (
          <Root aria-label="When" locale="en-US" {...(props as object)} onOpenChange={onOpenChange} />
        ),
      };
      const { setLocked } = setup(row, trigger);
      await userEvent.setup().keyboard('{Enter}');
      await frames();
      expect(must(content()).contains(document.activeElement)).toBe(true);
      expect(onBlur).not.toHaveBeenCalled();
      onOpenChange.mockClear();
      await setLocked(true);
      await frames();
      expect(content()).toBeNull();
      expect(onOpenChange).not.toHaveBeenCalled();
      expectLeftOnce();
      expect(onFocus).toHaveBeenCalledOnce();
    },
  );
});
