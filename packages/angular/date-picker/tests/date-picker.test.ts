import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports } from '@cocokits/angular/calendar';
import { datePickerAnatomy } from '@cocokits/machines/date-picker';
import { popoverAnatomy } from '@cocokits/machines/popover';
import { CckDatePickerImports } from '../index';
import {
  content,
  dayButton,
  frames,
  hiddenInputs,
  must,
  root,
  segment,
  shown,
  stubOverlayApis,
  trigger,
} from './fixtures';

const imports = [...CckDatePickerImports, ...CckCalendarImports];
const day = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker anatomy', () => {
  it('renders the root, the field, the segments, the trigger, its icon and the hidden input from the tag alone', async () => {
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" />`, {
      imports,
      componentProperties: { v: day('2026-12-05') },
    });
    const picker = root();
    expect(picker.tagName).toBe('CCK-DATE-PICKER');
    expect(picker.getAttribute('role')).toBe('group');
    expect(picker.getAttribute('data-state')).toBe('closed');
    expect(picker.hasAttribute('data-filled')).toBe(true);
    const field = must(picker.querySelector('.cck-date-picker__field'));
    expect(field.tagName).toBe('SPAN');
    expect(field.hasAttribute('role')).toBe(false);
    expect(field.hasAttribute('data-position')).toBe(false);
    const segments = [...field.children];
    expect(segments).toHaveLength(5);
    for (const child of segments) expect(child.classList.contains(datePickerAnatomy.classes.segment)).toBe(true);
    const button = trigger();
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains(datePickerAnatomy.classes.trigger)).toBe(true);
    expect(button.classList.contains(popoverAnatomy.classes.trigger)).toBe(true);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.hasAttribute('modal')).toBe(false);
    const icon = must(button.querySelector('.cck-date-picker__trigger-icon'));
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(picker.lastElementChild).toBe(hiddenInputs()[0]);
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('has no content, and none of the content area, while closed', async () => {
    await render(`<cck-date-picker aria-label="Visit"><p class="inside">inside</p></cck-date-picker>`, { imports });
    expect(content()).toBeNull();
    expect(document.querySelector('.inside')).toBeNull();
  });

  it('renders the popup with both classes, the dialog role and the name when open, and the content area after the calendar', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v"><p class="inside">inside</p></cck-date-picker>`,
      { imports, componentProperties: { v: day('2026-12-05') } },
    );
    await user.click(trigger());
    const popup = must(content());
    expect(popup.tagName).toBe('CCK-POPOVER-CONTENT');
    expect(popup.classList.contains(popoverAnatomy.classes.content)).toBe(true);
    expect(popup.classList.contains(datePickerAnatomy.classes.content)).toBe(true);
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('aria-modal')).toBe('true');
    expect(popup.getAttribute('aria-label')).toBe('Calendar');
    expect(popup.getAttribute('tabindex')).toBe('-1');
    expect(popup.getAttribute('data-state')).toBe('open');
    expect(root().getAttribute('data-state')).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(popup.id);
    const calendar = must(popup.querySelector('.cck-calendar'));
    expect(calendar.nextElementSibling?.className).toBe('inside');
  });

  it('renders two fields and a separator in a range picker', async () => {
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" startName="a" endName="b" />`, {
      imports,
      componentProperties: { v: { start: day('2026-12-05'), end: day('2026-12-12') } },
    });
    const fields = [...document.querySelectorAll('.cck-date-picker__field')];
    expect(fields.map((field) => field.getAttribute('data-position'))).toEqual(['start', 'end']);
    expect(fields.map((field) => field.getAttribute('role'))).toEqual(['group', 'group']);
    expect(fields.map((field) => field.getAttribute('aria-label'))).toEqual(['Start date', 'End date']);
    const separator = must(document.querySelector('.cck-date-picker__separator'));
    expect(separator.getAttribute('aria-hidden')).toBe('true');
    expect(separator.textContent).toBe('\u2013');
    expect(segment('month', 'Start date').textContent).toBe('12');
    expect(hiddenInputs().map((input) => input.value)).toEqual(['2026-12-05', '2026-12-12']);
  });

  it('names a segment by its unit, the side and the picker, and takes an own separator', async () => {
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" separator="to" />`, { imports });
    expect(segment('month', 'Start date, Trip')).toBeTruthy();
    expect(segment('day', 'End date, Trip')).toBeTruthy();
    expect(must(document.querySelector('.cck-date-picker__separator')).textContent).toBe('to');
  });
});

describe('DatePicker open and close', () => {
  it('opens on the trigger and reports once', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(`<cck-date-picker aria-label="Visit" (openedChange)="onOpened($event)" />`, {
      imports,
      componentProperties: { onOpened },
    });
    await user.click(trigger());
    expect(onOpened).toHaveBeenCalledTimes(1);
    expect(onOpened).toHaveBeenCalledWith(true);
  });

  it('opens on Alt+ArrowDown in a segment, and ArrowDown alone steps', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (openedChange)="onOpened($event)" />`,
      {
        imports,
        componentProperties: { v: day('2026-12-05'), onOpened },
      },
    );
    segment('day').focus();
    await user.keyboard('{ArrowDown}');
    expect(onOpened).not.toHaveBeenCalled();
    expect(segment('day').textContent).toBe('4');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(content()).not.toBeNull();
    expect(onOpened).toHaveBeenCalledWith(true);
    expect(segment('day').textContent).toBe('4');
  });

  it('renders the popup before the next event after Alt+ArrowDown in a segment, so the next key goes to it', async () => {
    const onOpened = vi.fn();
    await render(`<cck-date-picker aria-label="Visit" (openedChange)="onOpened($event)" />`, {
      imports,
      componentProperties: { onOpened },
    });
    segment('day').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }));
    await Promise.resolve();
    expect(content()).not.toBeNull();
    expect(onOpened.mock.calls).toEqual([[true]]);
  });

  it('closes on Escape, and focus returns to the trigger', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (openedChange)="onOpened($event)" />`,
      {
        imports,
        componentProperties: { v: day('2026-12-05'), onOpened },
      },
    );
    await user.click(trigger());
    await frames();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(onOpened.mock.calls).toEqual([[true], [false]]);
    expect(document.activeElement).toBe(trigger());
  });

  it('picks a day: the value is reported, then the popup closes', async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (valueChangeDetails)="onValue($event)" (openedChange)="onOpened($event)" />`,
      {
        imports,
        componentProperties: {
          v: day('2026-12-05'),
          onValue: (details: { value: Date | null }) => order.push(`value ${String(details.value?.getDate())}`),
          onOpened: (open: boolean) => order.push(`open ${String(open)}`),
        },
      },
    );
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(order).toEqual(['open true', 'value 10', 'open false']);
    expect(shown()).toEqual(['12', '10', '2026']);
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('stays open after a pick with closeOnSelect off, and keeps focus on the same cell', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" [closeOnSelect]="false" (openedChange)="onOpened($event)" />`,
      { imports, componentProperties: { v: day('2026-12-05'), onOpened } },
    );
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpened).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
    expect(shown()).toEqual(['12', '10', '2026']);
  });

  it('makes the page inert while open, and a press outside closes', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<main><button type="button">page</button></main><cck-date-picker aria-label="Visit" (openedChange)="onOpened($event)" />`,
      { imports, componentProperties: { onOpened } },
    );
    await user.click(trigger());
    await frames();
    // jsdom does not apply `inert` to a click, so this reads the attribute and the close only.
    expect(screen.getByText('page').closest('[inert]')).not.toBeNull();
    await user.click(screen.getByText('page'));
    await frames();
    expect(content()).toBeNull();
    expect(onOpened.mock.calls).toEqual([[true], [false]]);
  });

  it('follows a parent that writes the open state, and open() and close(), without reporting', async () => {
    const isOpen = signal(false);
    const onOpened = vi.fn();
    const view = await render(
      `<cck-date-picker #picker aria-label="Visit" [opened]="isOpen()" (openedChange)="onOpened($event)" />
       <button type="button" (click)="picker.close()">shut</button>`,
      { imports, componentProperties: { isOpen, onOpened } },
    );
    isOpen.set(true);
    view.fixture.detectChanges();
    await frames();
    expect(content()).not.toBeNull();
    isOpen.set(false);
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
    expect(onOpened).not.toHaveBeenCalled();
  });

  it('opens and closes with its methods, without reporting', async () => {
    const onOpened = vi.fn();
    const view = await render(`<cck-date-picker #picker aria-label="Visit" (openedChange)="onOpened($event)" />`, {
      imports,
      componentProperties: { onOpened },
    });
    const picker = view.fixture.debugElement.children[0]?.references.picker as { open(): void; close(): void };
    picker.open();
    view.fixture.detectChanges();
    await frames();
    expect(content()).not.toBeNull();
    picker.close();
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
    expect(onOpened).not.toHaveBeenCalled();
  });

  it('closes quietly when the picker becomes read-only', async () => {
    const user = userEvent.setup();
    const readonly = signal(false);
    const onOpened = vi.fn();
    const view = await render(
      `<cck-date-picker aria-label="Visit" [readonly]="readonly()" (openedChange)="onOpened($event)" />`,
      { imports, componentProperties: { readonly, onOpened } },
    );
    await user.click(trigger());
    readonly.set(true);
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
    expect(onOpened).toHaveBeenCalledTimes(1);
  });
});

describe('DatePicker focus', () => {
  it('moves focus to the focused day on open and keeps it there two frames later', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: day('2026-12-05') },
    });
    await user.click(trigger());
    await frames();
    const cell = dayButton('2026-12-05');
    expect(document.activeElement).toBe(cell);
    await frames();
    expect(document.activeElement).toBe(cell);
    expect(document.activeElement?.getAttribute('aria-label') ?? '').not.toMatch(/previous/i);
  });

  it('moves focus to the focused day when a segment opens it', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: day('2026-12-05') },
    });
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
  });

  it('moves focus to the focused day when the parent opens it, and back to the trigger when the parent closes it', async () => {
    const isOpen = signal(false);
    const view = await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" [opened]="isOpen()" />`, {
      imports,
      componentProperties: { v: day('2026-12-05'), isOpen },
    });
    isOpen.set(true);
    view.fixture.detectChanges();
    await frames();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
    isOpen.set(false);
    view.fixture.detectChanges();
    await frames();
    await frames();
    expect(document.activeElement).toBe(trigger());
  });
});

describe('DatePicker modal popup', () => {
  it('makes the page outside inert and loops Tab', async () => {
    const user = userEvent.setup();
    await render(
      `<main><button type="button">before</button></main><cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`,
      {
        imports,
        componentProperties: { v: day('2026-12-05') },
      },
    );
    await user.click(trigger());
    await frames();
    expect(screen.getByText('before').closest('[inert]')).not.toBeNull();
    const popup = must(content());
    const tabbables = [...popup.querySelectorAll<HTMLElement>('button')].filter((element) => element.tabIndex >= 0);
    must(tabbables.at(-1)).focus();
    await user.tab();
    await frames();
    expect(popup.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    await frames();
    expect(screen.getByText('before').closest('[inert]')).toBeNull();
  });
});

describe('DatePicker calendar inputs', () => {
  it('opens the calendar at the value, with the given months, bounds and blocked days', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" min="2026-12-03" max="2026-12-20" [numberOfMonths]="2" [isDateUnavailable]="blocked" />`,
      { imports, componentProperties: { v: day('2026-12-05'), blocked: (date: Date) => date.getDate() === 9 } },
    );
    await user.click(trigger());
    expect(document.querySelectorAll('.cck-calendar__grid')).toHaveLength(2);
    expect(dayButton('2026-12-05').closest('[data-selected]')).not.toBeNull();
    expect(
      dayButton('2026-12-02').hasAttribute('data-disabled') ||
        dayButton('2026-12-02').closest('[data-disabled]') !== null,
    ).toBe(true);
    expect(
      dayButton('2026-12-09').hasAttribute('data-unavailable') ||
        dayButton('2026-12-09').closest('[data-unavailable]') !== null,
    ).toBe(true);
  });

  it('starts the calendar at the start date when there is no value, in the start view', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Birthday" defaultFocusedValue="1990-06-15" defaultView="year" />`, {
      imports,
    });
    await user.click(trigger());
    expect(must(document.querySelector('.cck-calendar')).getAttribute('data-view')).toBe('year');
  });

  it('draws a range calendar in a range picker', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" [numberOfMonths]="2" />`, {
      imports,
      componentProperties: { v: { start: day('2026-12-05'), end: day('2026-12-12') } },
    });
    await user.click(trigger());
    expect(document.querySelectorAll('.cck-calendar__grid')).toHaveLength(2);
    expect(document.querySelectorAll('[data-selected]').length).toBeGreaterThan(1);
  });
});
