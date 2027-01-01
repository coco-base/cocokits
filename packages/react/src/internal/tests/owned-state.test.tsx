// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../../calendar';
import { selectedDays } from '../../calendar/tests/fixtures';
import { ChipList, type ChipListItem, type ChipListValue } from '../../chip-list';
import { DatePicker, DateRangePicker, type DateRange } from '../../date-picker';
import { dayButton, hiddenInputs, trigger } from '../../date-picker/tests/fixtures';
import { Paginator } from '../../paginator';
import { Popover } from '../../popover';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { must, nextFrame, nextTask, strict } from './choice-fixtures';
import { shown as segments, spinbuttons } from './date-time-fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const names = { 'aria-label': 'When', locale: 'en-US' } as const;
const day = (date: number): Date => new Date(2026, 11, date);
const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const press = async (element: HTMLElement): Promise<void> => {
  await userEvent.click(element);
  await settle();
};
/** Raises the first day segment by one. */
const raiseDay = async (): Promise<void> => {
  act(() => {
    must(spinbuttons().find((element) => element.dataset.type === 'day')).focus();
  });
  await userEvent.keyboard('{ArrowUp}');
  await settle();
};
const inputs = (): (string | undefined)[] => hiddenInputs().map(({ value }) => value);

/**
 * A parent that does not take the first change and answers the second one with the value shown before. It passes that
 * value for the first time, so it replaces the change.
 */
function useStubbornParent<T>(start: T): readonly [T, (next: T) => void] {
  const [value, setValue] = useState(start);
  const [changes] = useState<T[]>([]);
  return [
    value,
    (next) => {
      changes.push(next);
      if (changes.length === 2) setValue(changes[0]);
    },
  ];
}

describe('a component that keeps the value of the one inside it shows the same value', () => {
  it.each([
    ['DatePicker', DatePicker.Root],
    ['DateRangePicker', DateRangePicker.Root],
  ] as const)('%s: the open state of the popup', async (_name, Root) => {
    function Example(): ReactElement {
      const [open, setOpen] = useStubbornParent(false);
      return <Root {...names} open={open} onOpenChange={setOpen} />;
    }
    // The second change is the close: the first one opened the popup.
    render(strict(<Example />));
    await press(trigger());
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(must(document.querySelector<HTMLElement>('.cck-date-picker')).dataset.state).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('.cck-date-picker__content')).not.toBeNull();
  });

  function Single(): ReactElement {
    const [value, setValue] = useStubbornParent<Date | null>(day(5));
    return <DatePicker.Root {...names} name="day" closeOnSelect={false} value={value} onValueChange={setValue} />;
  }

  it('DatePicker: the calendar', async () => {
    render(strict(<Single />));
    await press(trigger());
    await press(dayButton('2026-12-10'));
    await press(dayButton('2026-12-15'));
    expect(inputs()).toEqual(['2026-12-10']);
    expect(selectedDays()).toEqual(['2026-12-10']);
  });

  it('DatePicker: the segments', async () => {
    render(strict(<Single />));
    await raiseDay();
    await raiseDay();
    expect(inputs()).toEqual(['2026-12-06']);
    expect(segments()).toEqual(['12', '6', '2026']);
  });

  function Range(): ReactElement {
    const [value, setValue] = useStubbornParent<DateRange | null>({ start: day(5), end: day(20) });
    return (
      <DateRangePicker.Root
        {...names}
        startName="from"
        endName="to"
        closeOnSelect={false}
        value={value}
        onValueChange={setValue}
      />
    );
  }

  it('DateRangePicker: the calendar', async () => {
    render(strict(<Range />));
    await press(trigger());
    for (const date of ['2026-12-10', '2026-12-11', '2026-12-15', '2026-12-16']) await press(dayButton(date));
    expect(inputs()).toEqual(['2026-12-10', '2026-12-11']);
    expect(selectedDays()).toEqual(['2026-12-10', '2026-12-11']);
  });

  it('DateRangePicker: the segments', async () => {
    render(strict(<Range />));
    await raiseDay();
    await raiseDay();
    expect(inputs()).toEqual(['2026-12-06', '2026-12-20']);
    expect(segments()).toEqual(['12', '6', '2026', '12', '20', '2026']);
  });

  it('Paginator: the page size', async () => {
    function Example(): ReactElement {
      const [pageSize, setPageSize] = useStubbornParent(10);
      return (
        <Paginator.Root length={237} pageSizeOptions={[10, 25, 50]} pageSize={pageSize} onPageSizeChange={setPageSize}>
          <Paginator.PageSize />
          <Paginator.RangeLabel />
        </Paginator.Root>
      );
    }
    render(strict(<Example />));
    for (const name of ['25', '50']) {
      await press(screen.getByRole('combobox'));
      await press(screen.getByRole('option', { name }));
    }
    expect(screen.getByRole('status').textContent).toBe('1–25 of 237');
    expect(screen.getByRole('combobox').textContent.trim()).toBe('25');
  });

  it('ChipList: the selected state of a chip', async () => {
    const start: ChipListValue<ChipListItem> = [{ value: 'Pizza', selected: false }];
    function Example(): ReactElement {
      const [value, setValue] = useStubbornParent(start);
      return <ChipList<ChipListItem> aria-label="Dishes" value={value} onValueChange={setValue} />;
    }
    render(strict(<Example />));
    const chip = (): HTMLElement => screen.getByRole('button', { name: 'Pizza' });
    await press(chip());
    expect(chip().getAttribute('aria-pressed')).toBe('true');
    await press(chip());
    expect(chip().getAttribute('aria-pressed')).toBe('true');
  });
});

describe('a component of the author inside an owned one keeps its own state', () => {
  it('a Popover in the popup of a DatePicker, and a Calendar in its calendar', async () => {
    render(
      strict(
        <DatePicker.Root {...names} defaultOpen>
          <DatePicker.Field />
          <DatePicker.Trigger />
          <DatePicker.Content>
            <Popover.Root>
              <Popover.Trigger>More</Popover.Trigger>
              <Popover.Content aria-label="More">Text</Popover.Content>
            </Popover.Root>
            <DatePicker.Calendar>
              <Calendar.Root aria-label="Own" defaultValue={day(5)} />
            </DatePicker.Calendar>
          </DatePicker.Content>
        </DatePicker.Root>,
      ),
    );
    await settle();
    expect(selectedDays()).toEqual(['2026-12-05']);
    await press(dayButton('2026-12-10'));
    expect(selectedDays()).toEqual(['2026-12-10']);
    await press(screen.getByRole('button', { name: 'More' }));
    expect(screen.queryByRole('dialog', { name: 'More' })).not.toBeNull();
  });
});
