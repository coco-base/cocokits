// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { createRef, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../../calendar';
import { Popover, PopoverClose } from '../../popover';
import { DatePicker, DateRangePicker, type DatePickerContentProps } from '../index';
import {
  content,
  dayButton,
  frames,
  must,
  RangeParts,
  root,
  spinbuttons,
  stubTopLayer,
  trigger,
  ymd,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The markup of the root, with the generated ids made equal. */
const markup = (): string => root().outerHTML.replace(/_r_[a-z0-9]+_/g, 'ID');
const popup = (): string => (content()?.outerHTML ?? '').replace(/_r_[a-z0-9]+_/g, 'ID');

describe('DatePicker composition', () => {
  it('renders the same DOM when every part is written out, closed and open', async () => {
    const user = userEvent.setup();
    const one = render(<DatePicker.Root aria-label="Visit" locale="en-US" defaultValue="2026-12-05" />);
    const alone = markup();
    await user.click(trigger());
    const aloneOpen = popup();
    one.unmount();
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US" defaultValue="2026-12-05">
        <DatePicker.Field>{(item) => <DatePicker.Segment segment={item} />}</DatePicker.Field>
        <DatePicker.Trigger>
          <DatePicker.TriggerIcon />
        </DatePicker.Trigger>
        <DatePicker.Content>
          <DatePicker.Calendar />
        </DatePicker.Content>
      </DatePicker.Root>,
    );
    expect(markup()).toBe(alone);
    await user.click(trigger());
    expect(popup()).toBe(aloneOpen);
  });

  it('renders the same DOM for a range picker with the parts written out', () => {
    const one = render(<DateRangePicker.Root aria-label="Trip" locale="en-US" />);
    const alone = markup();
    one.unmount();
    render(
      <DateRangePicker.Root aria-label="Trip" locale="en-US">
        <DateRangePicker.Field position="start" />
        <DateRangePicker.Separator />
        <DateRangePicker.Field position="end" />
        <DateRangePicker.Trigger />
        <DateRangePicker.Content />
      </DateRangePicker.Root>,
    );
    expect(markup()).toBe(alone);
  });

  it('gives a Field function a FieldSegment for each segment', () => {
    const seen: string[] = [];
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US" defaultValue="2026-12-05">
        <DatePicker.Field>
          {(item) => {
            seen.push(item.type);
            return <DatePicker.Segment segment={item} />;
          }}
        </DatePicker.Field>
      </DatePicker.Root>,
    );
    expect(seen.slice(0, 5)).toEqual(['month', 'literal', 'day', 'literal', 'year']);
  });

  it('keeps the behaviour of a trigger written with render', async () => {
    const user = userEvent.setup();
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US">
        <DatePicker.Field />
        <DatePicker.Trigger render={<button data-own="yes" />}>Open</DatePicker.Trigger>
        <DatePicker.Content />
      </DatePicker.Root>,
    );
    const button = screen.getByText('Open');
    expect(button.getAttribute('data-own')).toBe('yes');
    expect(button.classList.contains('cck-date-picker__trigger')).toBe(true);
    await user.click(button);
    expect(content()).not.toBeNull();
  });

  it("closes with a Popover.Close in the content, and the content after the calendar is the author's", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US" closeOnSelect={false}>
        <DatePicker.Field />
        <DatePicker.Trigger />
        <DatePicker.Content>
          <DatePicker.Calendar />
          <PopoverClose>Done</PopoverClose>
        </DatePicker.Content>
      </DatePicker.Root>,
    );
    await user.click(trigger());
    const calendar = document.querySelector('.cck-calendar');
    expect(calendar?.nextElementSibling?.textContent).toBe('Done');
    await user.click(screen.getByText('Done'));
    await frames();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('draws the calendar parts the author writes inside the picker calendar', async () => {
    const user = userEvent.setup();
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US" defaultValue="2026-12-05">
        <DatePicker.Field />
        <DatePicker.Trigger />
        <DatePicker.Content>
          <DatePicker.Calendar>
            <Calendar.Header>
              <Calendar.Heading />
            </Calendar.Header>
            <Calendar.Grid />
          </DatePicker.Calendar>
        </DatePicker.Content>
      </DatePicker.Root>,
    );
    await user.click(trigger());
    expect(document.querySelector('.cck-calendar__prev-trigger')).toBeNull();
    expect(document.querySelector('.cck-calendar__heading')).not.toBeNull();
  });

  it('keeps the time on a day pick and the day on a time edit, with a Time field on one value', async () => {
    const user = userEvent.setup();
    const { TimeField } = await import('../../time-field');
    function Both(): ReactElement {
      const [value, setValue] = useState<Date | null>(new Date(2026, 11, 5, 14, 35));
      return (
        <>
          <DatePicker.Root aria-label="Day" locale="en-US" value={value} onValueChange={setValue} />
          <TimeField.Root aria-label="Time" locale="en-US" hourCycle={24} value={value} onValueChange={setValue} />
          <output>
            {value === null ? 'none' : `${ymd(value) ?? ''} ${String(value.getHours())}:${String(value.getMinutes())}`}
          </output>
        </>
      );
    }
    render(<Both />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(screen.getByRole('status').textContent).toBe('2026-12-10 14:35');
    screen.getByRole('spinbutton', { name: /^hour/i }).focus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('status').textContent).toBe('2026-12-10 15:35');
  });
});

describe.each([
  {
    name: 'DatePicker',
    picker: (props?: DatePickerContentProps) => (
      <DatePicker.Root aria-label="Visit" locale="en-US" defaultValue="2026-12-05">
        <DatePicker.Field />
        <DatePicker.Trigger />
        <DatePicker.Content {...props} />
      </DatePicker.Root>
    ),
    pick: ['2026-12-10'],
  },
  {
    name: 'DateRangePicker',
    picker: (props?: DatePickerContentProps) => (
      <DateRangePicker.Root aria-label="Trip" locale="en-US" defaultValue={{ start: '2026-12-05', end: '2026-12-09' }}>
        <RangeParts />
        <DateRangePicker.Trigger />
        <DateRangePicker.Content {...props} />
      </DateRangePicker.Root>
    ),
    pick: ['2026-12-10', '2026-12-12'],
  },
])('the opening focus of $name', ({ picker, pick }) => {
  const focusedDay = (): HTMLElement => dayButton('2026-12-05');
  const filters = (): HTMLElement | null => document.querySelector<HTMLElement>('[aria-label="Filters"]');
  const openings: readonly { readonly by: string; readonly open: (user: UserEvent) => Promise<void> }[] = [
    { by: 'a press on the trigger', open: async (user) => user.click(trigger()) },
    {
      by: 'Enter on the trigger',
      open: async (user) => {
        trigger().focus();
        await user.keyboard('{Enter}');
      },
    },
    {
      by: 'Alt+ArrowDown on a segment',
      open: async (user) => {
        must(spinbuttons()[0]).focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
  ];

  it.each(openings)('goes to the day inside a Popover, which stays open: $by', async ({ open }) => {
    const user = userEvent.setup();
    const onOuter = vi.fn();
    render(
      <Popover.Root onOpenChange={onOuter}>
        <Popover.Trigger>Filter</Popover.Trigger>
        <Popover.Content aria-label="Filters">{picker()}</Popover.Content>
      </Popover.Root>,
    );
    await user.click(screen.getByText('Filter'));
    await frames();
    onOuter.mockClear();
    await open(user);
    await frames();
    expect(content()).not.toBeNull();
    expect(filters()).not.toBeNull();
    expect(document.activeElement).toBe(focusedDay());
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    await open(user);
    await frames();
    for (const day of pick) await user.click(dayButton(day));
    await frames();
    expect(content()).toBeNull();
    expect(filters()).not.toBeNull();
    expect(onOuter).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await frames();
    expect(filters()).toBeNull();
    expect(onOuter).toHaveBeenCalledOnce();
  });

  it('goes to the day at each opening with forceMount', async () => {
    const user = userEvent.setup();
    render(picker({ forceMount: true }));
    for (let opening = 1; opening <= 2; opening += 1) {
      expect(document.activeElement).not.toBe(focusedDay());
      await user.click(trigger());
      await frames();
      expect(document.activeElement).toBe(focusedDay());
      await user.keyboard('{Escape}');
      await frames();
      expect(document.activeElement).toBe(trigger());
    }
  });

  it('stays where a prevented onOpenAutoFocus put it', async () => {
    const user = userEvent.setup();
    render(
      picker({
        children: (
          <>
            <DatePicker.Calendar />
            <button type="button">Today</button>
          </>
        ),
        onOpenAutoFocus: (event) => {
          event.preventDefault();
          screen.getByText('Today').focus();
        },
      }),
    );
    await user.click(trigger());
    await frames();
    expect(document.activeElement).toBe(screen.getByText('Today'));
  });

  it('moves nowhere when onOpenAutoFocus is prevented', async () => {
    const user = userEvent.setup();
    render(
      picker({
        onOpenAutoFocus: (event) => {
          event.preventDefault();
        },
      }),
    );
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('goes to the day of a calendar that the author writes in the content', async () => {
    const user = userEvent.setup();
    render(
      picker({
        children: (
          <>
            <button type="button">First</button>
            <Calendar.Root defaultValue="2026-12-10" />
          </>
        ),
      }),
    );
    await user.click(trigger());
    await frames();
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
  });

  it('goes to the first control when the calendar has no grid', async () => {
    const user = userEvent.setup();
    render(
      picker({
        children: (
          <>
            <DatePicker.Calendar>
              <button type="button">First</button>
            </DatePicker.Calendar>
            <button type="button">Last</button>
          </>
        ),
      }),
    );
    await user.click(trigger());
    await frames();
    expect(document.activeElement).toBe(screen.getByText('First'));
  });

  it('goes to the first control of a content with no calendar', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLDivElement>();
    render(picker({ ref, children: <button type="button">Next week</button> }));
    await user.click(trigger());
    await frames();
    expect(document.activeElement).toBe(screen.getByText('Next week'));
    expect(ref.current).toBe(content());
  });
});
