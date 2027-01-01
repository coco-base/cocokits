import type { ComponentProps } from 'react';
// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePicker } from '../index';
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
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker anatomy', () => {
  it('renders the root, the field, the segments, the trigger, its icon and the hidden input from the root alone', () => {
    render(<Picker defaultValue="2026-12-05" />);
    const picker = root();
    expect(picker.getAttribute('role')).toBe('group');
    expect(picker.getAttribute('data-state')).toBe('closed');
    expect(picker.hasAttribute('data-filled')).toBe(true);
    const field = must(picker.querySelector('.cck-date-picker__field'));
    expect(field.tagName).toBe('SPAN');
    expect(field.hasAttribute('role')).toBe(false);
    const segments = [...field.children];
    expect(segments).toHaveLength(5);
    for (const child of segments) expect(child.classList.contains('cck-date-picker__segment')).toBe(true);
    const button = trigger();
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('cck-date-picker__trigger')).toBe(true);
    expect(button.classList.contains('cck-popover__trigger')).toBe(true);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    const icon = must(button.querySelector('.cck-date-picker__trigger-icon'));
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(picker.lastElementChild).toBe(hiddenInputs()[0]);
  });

  it('has no content, and none of the content area, while closed', () => {
    render(
      <Picker>
        <DatePicker.Field />
        <DatePicker.Trigger />
        <DatePicker.Content>
          <DatePicker.Calendar />
          <button>inside</button>
        </DatePicker.Content>
      </Picker>,
    );
    expect(content()).toBeNull();
    expect(screen.queryByText('inside')).toBeNull();
  });

  it('renders the popup with both classes, the dialog role and the name when open', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    await user.click(trigger());
    const popup = must(content());
    expect(popup.classList.contains('cck-popover__content')).toBe(true);
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('aria-modal')).toBe('true');
    expect(popup.getAttribute('aria-label')).toBe('Calendar');
    expect(popup.getAttribute('tabindex')).toBe('-1');
    expect(popup.getAttribute('data-state')).toBe('open');
    expect(root().getAttribute('data-state')).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(popup.id);
    expect(popup.querySelector('.cck-calendar')).not.toBeNull();
  });

  it('renders two fields and a separator in a range picker', () => {
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    const fields = [...document.querySelectorAll('.cck-date-picker__field')];
    expect(fields.map((field) => field.getAttribute('data-position'))).toEqual(['start', 'end']);
    expect(fields.map((field) => field.getAttribute('role'))).toEqual(['group', 'group']);
    expect(fields.map((field) => field.getAttribute('aria-label'))).toEqual(['Start date', 'End date']);
    const separator = must(document.querySelector('.cck-date-picker__separator'));
    expect(separator.getAttribute('aria-hidden')).toBe('true');
    expect(separator.textContent).toBe('\u2013');
    expect(segment('month', 'Start date').textContent).toBe('12');
    expect(hiddenInputs()).toHaveLength(2);
  });

  it('types the segment the children function of the field gets', () => {
    render(
      <Picker defaultValue="2026-12-05">
        <DatePicker.Field>
          {(segment) => {
            // @ts-expect-error a segment has no field `nope`
            expect(segment.nope).toBeUndefined();
            return segment.text;
          }}
        </DatePicker.Field>
      </Picker>,
    );
    expect(must(document.querySelector('.cck-date-picker__field')).textContent).toBe('12/5/2026');
  });

  it('names a segment by its unit, the side and the picker', () => {
    render(<RangePicker />);
    expect(segment('month', 'Start date, Trip')).toBeTruthy();
    expect(segment('day', 'End date, Trip')).toBeTruthy();
  });
});

describe('DatePicker open and close', () => {
  it('opens on the trigger and reports once with the reason trigger', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Picker onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(true);
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'trigger' });
  });

  it('opens on Alt+ArrowDown in a segment with the reason field, and ArrowDown alone steps', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Picker defaultValue="2026-12-05" onOpenChange={onOpenChange} />);
    segment('day').focus();
    await user.keyboard('{ArrowDown}');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(segment('day').textContent).toBe('4');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(content()).not.toBeNull();
    expect(onOpenChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'field' });
    expect(segment('day', undefined).textContent).toBe('4');
  });

  it('closes on Escape, and focus returns to the trigger', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Picker defaultValue="2026-12-05" onOpenChange={onOpenChange} />);
    await user.click(trigger());
    await frames();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'escape' });
    expect(document.activeElement).toBe(trigger());
  });

  it('picks a day: the value is reported, then the popup closes with the reason select', async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    const onValueChange = vi.fn((value: Date | null) => order.push(`value ${String(value?.getDate() ?? 'null')}`));
    const onOpenChange = vi.fn<NonNullable<ComponentProps<typeof Picker>['onOpenChange']>>((open) =>
      order.push(`open ${String(open)}`),
    );
    render(<Picker defaultValue="2026-12-05" onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(order).toEqual(['open true', 'value 10', 'open false']);
    expect(onOpenChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'select' });
    expect(shown()).toEqual(['12', '10', '2026']);
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('stays open after a pick with closeOnSelect off, and keeps focus on the same cell', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Picker defaultValue="2026-12-05" closeOnSelect={false} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
    expect(shown()).toEqual(['12', '10', '2026']);
  });

  it('makes the page inert while open, and closes on a press outside', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <>
        <button>page</button>
        <Picker onOpenChange={onOpenChange} />
      </>,
    );
    await user.click(trigger());
    await frames();
    // jsdom does not apply `inert` to a click: the page being inert at press time is what stops it in a browser.
    expect(screen.getByText('page').closest('[inert]')).not.toBeNull();
    await user.click(screen.getByText('page'));
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange.mock.calls[1]?.[1]).toMatchObject({ reason: 'outside-press' });
  });

  it('follows a parent that writes the open state, without reporting', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Picker open={false} onOpenChange={onOpenChange} />);
    rerender(<Picker open onOpenChange={onOpenChange} />);
    await frames();
    expect(content()).not.toBeNull();
    rerender(<Picker open={false} onOpenChange={onOpenChange} />);
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes quietly when the picker becomes read-only', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Picker onOpenChange={onOpenChange} />);
    await user.click(trigger());
    rerender(<Picker readOnly onOpenChange={onOpenChange} />);
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });
});

describe('data-range on the calendar in the popup', () => {
  it.each([
    ['a range picker', RangePicker, ''],
    ['a single picker', Picker, null],
  ] as const)('reads it from the calendar root of %s', async (_name, Example, expected) => {
    render(<Example />);
    await userEvent.setup().click(trigger());
    await frames();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-range')).toBe(expected);
  });
});

describe('DatePicker focus', () => {
  it('moves focus to the focused day on open and keeps it there two frames later', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    await user.click(trigger());
    await frames(1);
    const cell = dayButton('2026-12-05');
    expect(document.activeElement).toBe(cell);
    await frames(2);
    expect(document.activeElement).toBe(cell);
    expect(document.activeElement?.getAttribute('aria-label')).not.toMatch(/previous/i);
  });

  it('moves focus to the focused day when a segment opens it', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames(3);
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
  });

  it('moves focus to the focused day when the parent opens it', async () => {
    const { rerender } = render(<Picker defaultValue="2026-12-05" open={false} />);
    rerender(<Picker defaultValue="2026-12-05" open />);
    await frames(3);
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
  });

  it('gives focus back to the trigger when the parent closes it', async () => {
    const { rerender } = render(<Picker defaultValue="2026-12-05" open={false} />);
    rerender(<Picker defaultValue="2026-12-05" open />);
    await frames(2);
    rerender(<Picker defaultValue="2026-12-05" open={false} />);
    await frames(3);
    expect(document.activeElement).toBe(trigger());
  });
});

describe('DatePicker modal popup', () => {
  it('makes the page outside inert and loops Tab', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>before</button>
        <Picker defaultValue="2026-12-05" />
      </>,
    );
    await user.click(trigger());
    await frames();
    expect(screen.getByText('before').closest('[inert]')).not.toBeNull();
    const popup = must(content());
    const tabbables = [...popup.querySelectorAll<HTMLElement>('button')].filter((element) => element.tabIndex >= 0);
    must(tabbables.at(-1)).focus();
    await user.tab();
    expect(popup.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    await frames();
    expect(screen.getByText('before').closest('[inert]')).toBeNull();
  });
});

describe('DatePicker calendar inputs', () => {
  it('opens the calendar at the value, with the given view, months and bounds', async () => {
    const user = userEvent.setup();
    render(
      <Picker
        defaultValue="2026-12-05"
        min="2026-12-03"
        max="2026-12-20"
        numberOfMonths={2}
        isDateUnavailable={(date) => date.getDate() === 9}
      />,
    );
    await user.click(trigger());
    expect(document.querySelectorAll('.cck-calendar__grid')).toHaveLength(2);
    expect(dayButton('2026-12-05').closest('[data-selected]')).not.toBeNull();
    expect(
      dayButton('2026-12-02').hasAttribute('data-disabled') ||
        dayButton('2026-12-02').closest('[data-disabled]') !== null,
    ).toBe(true);
    expect(
      dayButton('2026-12-09').closest('[data-unavailable]') ?? dayButton('2026-12-09').hasAttribute('data-unavailable'),
    ).toBeTruthy();
  });

  it('starts the calendar at the start date when there is no value, in the start view', async () => {
    const user = userEvent.setup();
    render(<Picker defaultFocusedValue="1990-06-15" defaultView="year" />);
    await user.click(trigger());
    const calendar = must(document.querySelector('.cck-calendar'));
    expect(calendar.getAttribute('data-view')).toBe('year');
  });

  it.each([
    { name: 'Date picker', ui: <Picker defaultFocusedValue="1990-06-15" defaultView="month" /> },
    { name: 'Date range picker', ui: <RangePicker defaultFocusedValue="1990-06-15" defaultView="month" /> },
  ])('opens the popup of a $name on defaultFocusedValue and defaultView, each time it opens', async ({ ui }) => {
    const user = userEvent.setup();
    const shownMonth = (): (string | null)[] => [
      must(document.querySelector('.cck-calendar')).getAttribute('data-view'),
      must(document.querySelector('.cck-calendar__heading')).textContent,
    ];
    render(ui);
    await user.click(trigger());
    await frames();
    expect(shownMonth()).toEqual(['month', '1990']);
    await user.click(must(document.querySelector<HTMLElement>('.cck-calendar__next-trigger')));
    await user.click(must(document.querySelector<HTMLElement>('[data-value="1991-03-01"]')));
    expect(shownMonth()).toEqual(['day', 'March 1991']);
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    await user.click(trigger());
    await frames();
    expect(shownMonth()).toEqual(['month', '1990']);
  });

  it('shows a value written while the popup is closed when it opens', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Picker value={new Date(2026, 11, 5)} />);
    await user.click(trigger());
    await frames();
    await user.click(must(document.querySelector<HTMLElement>('.cck-calendar__next-trigger')));
    await user.keyboard('{Escape}');
    await frames();
    rerender(<Picker value={new Date(2027, 2, 9)} />);
    await user.click(trigger());
    await frames();
    expect(must(document.querySelector('.cck-calendar__heading')).textContent).toBe('March 2027');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-03-09');
  });

  it('draws a range calendar in a range picker', async () => {
    const user = userEvent.setup();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} numberOfMonths={2} />);
    await user.click(trigger());
    expect(document.querySelectorAll('.cck-calendar__grid')).toHaveLength(2);
    expect(document.querySelectorAll('[data-selected]').length).toBeGreaterThan(1);
  });
});
