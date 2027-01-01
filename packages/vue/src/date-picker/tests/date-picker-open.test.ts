// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  content,
  dayButton,
  hiddenInputs,
  must,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  shown,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('DatePicker open and close', () => {
  it('opens on the trigger and reports once', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => picker({ 'onUpdate:open': onOpen }));
    await user.click(trigger());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(true);
  });

  it('opens on Alt+ArrowDown in a segment, and ArrowDown alone steps', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', 'onUpdate:open': onOpen }));
    segment('day').focus();
    await user.keyboard('{ArrowDown}');
    expect(onOpen).not.toHaveBeenCalled();
    expect(segment('day').textContent).toBe('4');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    expect(content()).not.toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(segment('day').textContent).toBe('4');
  });

  it('closes on Escape, and focus returns to the trigger', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    expect(onOpen).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('reports the value before the open state when a pick closes the popup', async () => {
    const user = userEvent.setup();
    const order: string[] = [];
    mountView(() =>
      picker({
        defaultFocusedValue: '2026-12-01',
        'onUpdate:modelValue': () => order.push('value'),
        'onUpdate:open': (open: boolean) => order.push(open ? 'open' : 'close'),
      }),
    );
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await settle();
    expect(order).toEqual(['open', 'value', 'close']);
    expect(shown()).toEqual(['12', '10', '2026']);
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('stays open after a pick with closeOnSelect off, and keeps focus on the same cell', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', closeOnSelect: false, 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await settle();
    expect(content()).not.toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
  });

  it('closes on a press outside, with the page inert while open', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => [h('button', null, 'page'), picker({ 'onUpdate:open': onOpen })]);
    await user.click(trigger());
    await settle();
    expect(screen.getByText('page').closest('[inert]')).not.toBeNull();
    await user.click(screen.getByText('page'));
    await settle();
    expect(content()).toBeNull();
    expect(onOpen).toHaveBeenLastCalledWith(false);
    expect(screen.getByText('page').closest('[inert]')).toBeNull();
  });

  it('follows a parent that writes the open state, without reporting', async () => {
    const open = ref(false);
    const onOpen = vi.fn();
    mountView(() => picker({ open: open.value, 'onUpdate:open': onOpen }));
    open.value = true;
    await nextTick();
    await settle();
    expect(content()).not.toBeNull();
    open.value = false;
    await nextTick();
    await settle();
    expect(content()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('is open from defaultOpen without a report, and opens at once over an `open` the parent keeps', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    mountView(() => picker({ defaultOpen: true, 'onUpdate:open': onOpen }));
    await settle();
    expect(content()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    cleanup();
    mountView(() => picker({ open: false, 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(content()).not.toBeNull();
  });
});

describe('DatePicker focus', () => {
  it('moves focus to the focused day on open and keeps it there later, not on the previous button', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    await user.click(trigger());
    await settle();
    const cell = dayButton('2026-12-05');
    expect(document.activeElement).toBe(cell);
    await settle();
    expect(document.activeElement).toBe(cell);
  });

  it('moves focus to the focused day when a segment or the parent opens it', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
    cleanup();
    const open = ref(false);
    mountView(() => picker({ defaultValue: '2026-12-05', open: open.value }));
    open.value = true;
    await nextTick();
    await settle();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
    open.value = false;
    await nextTick();
    await settle();
    expect(document.activeElement).toBe(trigger());
  });
});

describe('DatePicker modal popup', () => {
  it('makes the page outside inert and loops Tab', async () => {
    const user = userEvent.setup();
    mountView(() => [h('button', null, 'before'), picker({ defaultValue: '2026-12-05' })]);
    await user.click(trigger());
    await settle();
    expect(screen.getByText('before').closest('[inert]')).not.toBeNull();
    const popup = must(content());
    const tabbables = [...popup.querySelectorAll<HTMLElement>('button')].filter((element) => element.tabIndex >= 0);
    must(tabbables.at(-1)).focus();
    await user.tab();
    expect(popup.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.getByText('before').closest('[inert]')).toBeNull();
  });
});

describe('DatePicker calendar inputs', () => {
  it('opens the calendar at the value, with the given months and bounds', async () => {
    const user = userEvent.setup();
    mountView(() =>
      picker({
        defaultValue: '2026-12-05',
        min: '2026-12-03',
        max: '2026-12-20',
        numberOfMonths: 2,
        isDateUnavailable: (date: Date) => date.getDate() === 9,
      }),
    );
    await user.click(trigger());
    await settle();
    expect(document.querySelectorAll('.cck-calendar__grid')).toHaveLength(2);
    expect(dayButton('2026-12-05').hasAttribute('data-selected')).toBe(true);
    expect(dayButton('2026-12-02').hasAttribute('data-disabled')).toBe(true);
    expect(dayButton('2026-12-09').hasAttribute('data-unavailable')).toBe(true);
  });

  it('starts the calendar at the start date when there is no value, in the start view', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultFocusedValue: '1990-06-15', defaultView: 'year' }));
    await user.click(trigger());
    await settle();
    expect(must(document.querySelector('.cck-calendar')).getAttribute('data-view')).toBe('year');
  });

  it.each([
    ['Date picker', picker],
    ['Date range picker', rangePicker],
  ])('opens the popup of a %s on defaultFocusedValue and defaultView, each time it opens', async (_name, make) => {
    const user = userEvent.setup();
    const heading = (): string | null => must(document.querySelector('.cck-calendar__heading')).textContent;
    const shownView = (): string | null => must(document.querySelector('.cck-calendar')).getAttribute('data-view');
    mountView(() => make({ defaultFocusedValue: '1990-06-15', defaultView: 'month' }));
    await user.click(trigger());
    await settle();
    expect([shownView(), heading()]).toEqual(['month', '1990']);
    await user.click(must(document.querySelector<HTMLElement>('.cck-calendar__next-trigger')));
    await user.click(dayButton('1991-03-01'));
    expect([shownView(), heading()]).toEqual(['day', 'March 1991']);
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    await user.click(trigger());
    await settle();
    expect([shownView(), heading()]).toEqual(['month', '1990']);
  });

  it('shows a value that the parent wrote while the popup was closed', async () => {
    const user = userEvent.setup();
    const value = shallowRef<Date | null>(null);
    mountView(() =>
      picker({ modelValue: value.value, 'onUpdate:modelValue': vi.fn(), defaultFocusedValue: '1990-06-15' }),
    );
    await user.click(trigger());
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    value.value = new Date(2026, 11, 5);
    await nextTick();
    await user.click(trigger());
    await settle();
    expect(must(document.querySelector('.cck-calendar__heading')).textContent).toBe('December 2026');
    expect(dayButton('2026-12-05').tabIndex).toBe(0);
  });

  it('draws a range calendar in a range picker, and reports the ordered range after the second pick', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => rangePicker({ defaultFocusedValue: '2026-12-01', 'onUpdate:modelValue': onUpdate }));
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
    await user.click(dayButton('2026-12-03'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    const range = onUpdate.mock.calls[0]?.[0] as { start: Date; end: Date };
    expect([range.start.getDate(), range.end.getDate()]).toEqual([3, 10]);
    await waitFor(() => {
      expect(content()).toBeNull();
    });
    expect(shown()).toEqual(['12', '3', '2026', '12', '10', '2026']);
    expect(hiddenInputs().map((input) => input.value)).toEqual(['2026-12-03', '2026-12-10']);
  });

  it('drops the range anchor with the first Escape and closes with the next', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ defaultFocusedValue: '2026-12-01' }));
    await user.click(trigger());
    await settle();
    await user.click(dayButton('2026-12-10'));
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
  });
});

describe('the calendar in the popup', () => {
  it.each([
    ['DatePickerRoot', picker, false],
    ['DateRangePickerRoot', rangePicker, true],
  ])('of a %s has data-range only for a range', async (_name, make, range) => {
    const user = userEvent.setup();
    mountView(() => make());
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar')?.hasAttribute('data-range')).toBe(range);
  });
});
