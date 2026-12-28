// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DateRange } from '../../calendar';
import type { DateRangePickerRootProps } from '../index';
import {
  content,
  dayButton,
  frames,
  hiddenInputs,
  must,
  Picker,
  RangePicker,
  root,
  segment,
  shown,
  stubTopLayer,
  trigger,
  ymd,
} from './fixtures';

type User = ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// A month of one digit: its first Backspace empties it, so clearing the field reports no other date on the way.
const RANGE: DateRange = { start: new Date(2026, 2, 5, 9, 30), end: new Date(2026, 2, 12, 17, 45) };
const RANGE_TEXTS = ['3', '5', '2026', '3', '12', '2026'];
const EMPTY = ['mm', 'dd', 'yyyy'];

/** The shown texts, also while the modal popup hides the segments from the queries by role. */
const texts = (): (string | null)[] =>
  [...document.querySelectorAll('[role="spinbutton"]')].map((element) => element.textContent);

async function clear(user: User, units: readonly string[], side?: string): Promise<void> {
  for (const unit of units) {
    const element = segment(unit, side);
    element.focus();
    for (let index = element.textContent.length; index > 0; index -= 1) await user.keyboard('{Backspace}');
  }
}

async function pick(user: User, ...days: readonly string[]): Promise<void> {
  await user.click(trigger());
  await frames();
  for (const day of days) await user.click(dayButton(day));
  await frames();
}

const copyOf = (range: DateRange): DateRange => ({ start: new Date(range.start), end: new Date(range.end) });

type Change = NonNullable<DateRangePickerRootProps['onValueChange']>;

interface CaseProps extends Pick<DateRangePickerRootProps, 'closeOnSelect'> {
  readonly onValueChange: Change;
}

function Uncontrolled(props: CaseProps): ReactElement {
  return <RangePicker defaultValue={RANGE} {...props} />;
}

function WritesBack({ onValueChange, ...props }: CaseProps): ReactElement {
  const [value, setValue] = useState<DateRange | null>(RANGE);
  return (
    <RangePicker
      {...props}
      value={value}
      onValueChange={(next, details) => {
        onValueChange(next, details);
        setValue(next && copyOf(next));
      }}
    />
  );
}

function KeepsObjects(props: CaseProps): ReactElement {
  return <RangePicker {...props} value={RANGE} />;
}

describe.each([
  ['uncontrolled', Uncontrolled],
  ['controlled, the parent writes the value back', WritesBack],
  ['controlled, the parent keeps the same objects', KeepsObjects],
])('DateRangePicker, a pick of the range that is the value: %s', (_name, Case) => {
  it.each([
    ['Start date', false],
    ['Start date', true],
    ['End date', false],
  ])('fills the cleared %s field at once (StrictMode: %s)', async (side, strict) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<Change>();
    const ui = <Case onValueChange={onValueChange} />;
    render(strict ? <StrictMode>{ui}</StrictMode> : ui);
    await clear(user, ['month', 'day', 'year'], side);
    expect(shown()).toEqual(side === 'Start date' ? [...EMPTY, '3', '12', '2026'] : ['3', '5', '2026', ...EMPTY]);
    expect(onValueChange).not.toHaveBeenCalled();

    await pick(user, '2026-03-05', '2026-03-12');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const range = must(onValueChange.mock.calls[0]?.[0]);
    expect(range).toEqual(RANGE);
    expect(content()).toBeNull();
    expect(root().contains(document.activeElement)).toBe(true);
    expect(shown()).toEqual(RANGE_TEXTS);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    expect(hiddenInputs().map((input) => input.value)).toEqual(['2026-03-05', '2026-03-12']);
  });

  it('fills the cleared field while the popup stays open', async () => {
    const user = userEvent.setup();
    render(<Case closeOnSelect={false} onValueChange={vi.fn()} />);
    await clear(user, ['month', 'day', 'year'], 'Start date');
    await pick(user, '2026-03-05', '2026-03-12');
    expect(content()).not.toBeNull();
    expect(texts()).toEqual(RANGE_TEXTS);
  });
});

describe('DateRangePicker, a parent that refuses another range', () => {
  it('keeps the display as it was', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<Change>();
    render(<KeepsObjects onValueChange={onValueChange} />);
    await clear(user, ['month', 'day', 'year'], 'Start date');
    await pick(user, '2026-03-17', '2026-03-20');
    expect(ymd(must(onValueChange.mock.calls[0]?.[0]).start)).toBe('2026-03-17');
    expect(shown()).toEqual([...EMPTY, '3', '12', '2026']);
  });

  it('fills the field with a later pick of the range that is the value', async () => {
    const user = userEvent.setup();
    render(<KeepsObjects onValueChange={vi.fn()} />);
    await clear(user, ['month', 'day', 'year'], 'Start date');
    await pick(user, '2026-03-17', '2026-03-20');
    await pick(user, '2026-03-05', '2026-03-12');
    expect(shown()).toEqual(RANGE_TEXTS);
  });
});

describe('DatePicker, a pick of the day that was the value', () => {
  const DAY = new Date(2026, 2, 5, 9, 30);
  // The month the calendar opens on once the field is empty.
  const month = { defaultFocusedValue: '2026-03-01' };

  function DayWritesBack(): ReactElement {
    const [value, setValue] = useState<Date | null>(DAY);
    return <Picker {...month} value={value} onValueChange={setValue} />;
  }

  describe.each([
    ['uncontrolled', <Picker key="a" {...month} defaultValue={DAY} />],
    ['controlled, the parent writes the value back', <DayWritesBack key="b" />],
    ['controlled, the parent keeps the same object', <Picker key="c" {...month} value={DAY} />],
  ])('%s', (_name, ui) => {
    it.each([
      ['one segment', ['day']],
      ['two segments', ['month', 'day']],
      ['every segment', ['month', 'day', 'year']],
    ])('shows it at once after clearing %s', async (_units, units) => {
      const user = userEvent.setup();
      render(<StrictMode>{ui}</StrictMode>);
      await clear(user, units);
      await pick(user, '2026-03-05');
      // The popup is still open where the day stayed the value: picking the selected day again changes nothing.
      expect(texts()).toEqual(['3', '5', '2026']);
      expect(hiddenInputs()[0]?.value).toBe('2026-03-05');
    });
  });
});
