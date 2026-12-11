// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../../calendar';
import { PopoverClose } from '../../popover';
import { DatePicker, DateRangePicker } from '../index';
import { content, dayButton, frames, root, stubTopLayer, trigger, ymd } from './fixtures';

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
