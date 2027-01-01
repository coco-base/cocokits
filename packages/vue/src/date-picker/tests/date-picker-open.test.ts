// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef } from 'vue';
import { FormField } from '../../form-field';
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
  spinbuttons,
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

  it('closes quietly when the picker becomes read-only', async () => {
    const user = userEvent.setup();
    const readonly = ref(false);
    const onOpen = vi.fn();
    mountView(() => picker({ readonly: readonly.value, 'onUpdate:open': onOpen }));
    await user.click(trigger());
    readonly.value = true;
    await nextTick();
    await settle();
    expect(content()).toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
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

interface BoundRow {
  readonly name: string;
  readonly listens: boolean;
  /** The bound `open` before, during and after the lock; `'again'` is `false` and then `true`. */
  readonly opens: readonly [boolean | undefined, boolean | 'again' | undefined, boolean | undefined];
  readonly result: boolean;
}

interface LockRow {
  readonly name: string;
  readonly own: { readonly readonly?: boolean; readonly disabled?: boolean };
  readonly field: { readonly readonly?: boolean; readonly disabled?: boolean };
}

const LOCKS: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readonly: true }, field: {} },
  { name: 'disabled by itself', own: { disabled: true }, field: {} },
  { name: 'read-only by its FormField', own: {}, field: { readonly: true } },
  { name: 'disabled by its FormField', own: {}, field: { disabled: true } },
];

describe.each([
  { kind: 'DatePickerRoot', make: picker },
  { kind: 'DateRangePickerRoot', make: rangePicker },
])('$kind after a close by a lock', ({ make }) => {
  /** A picker in a FormField; returns what sets its lock. `props` are read again on each render. */
  const mountOpen = (props: () => Record<string, unknown>, initial: LockRow | null = null) => {
    const lock = shallowRef<LockRow | null>(initial);
    mountView(() => h(FormField, { ...lock.value?.field }, () => make({ ...lock.value?.own, ...props() })));
    return async (next: LockRow | null): Promise<void> => {
      lock.value = next;
      await nextTick();
      await settle();
    };
  };
  /** The same with a listener for `update:open`. */
  const mountLocked = (props: () => Record<string, unknown> = () => ({}), initial: LockRow | null = null) => {
    const onOpen = vi.fn();
    return { onOpen, set: mountOpen(() => ({ ...props(), 'onUpdate:open': onOpen }), initial) };
  };

  const openByUser = [
    {
      way: 'a press on the trigger',
      act: async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(trigger());
      },
    },
    {
      way: 'Alt+ArrowDown',
      act: async (user: ReturnType<typeof userEvent.setup>) => {
        must(spinbuttons()[0]).focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
  ];

  describe.each(LOCKS)('$name', (lock) => {
    it('stays closed when the fact goes away, and emits nothing', async () => {
      const user = userEvent.setup();
      const { onOpen, set } = mountLocked();
      await user.click(trigger());
      await settle();
      onOpen.mockClear();
      await set(lock);
      expect(content()).toBeNull();
      await set(null);
      expect(content()).toBeNull();
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(onOpen).not.toHaveBeenCalled();
    });

    it.each(openByUser)('opens again on $way and emits true once', async ({ act }) => {
      const user = userEvent.setup();
      const { onOpen, set } = mountLocked();
      await user.click(trigger());
      await settle();
      await set(lock);
      await set(null);
      onOpen.mockClear();
      await act(user);
      await settle();
      expect(content()).not.toBeNull();
      expect(onOpen.mock.calls).toEqual([[true]]);
      await user.keyboard('{Escape}');
      await settle();
      expect(content()).toBeNull();
      expect(onOpen.mock.calls).toEqual([[true], [false]]);
    });

    it('opens again for a bound open that still says true, without an emit', async () => {
      const { onOpen, set } = mountLocked(() => ({ open: true }));
      await settle();
      expect(content()).not.toBeNull();
      await set(lock);
      expect(content()).toBeNull();
      await set(null);
      expect(content()).not.toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
    });

    it('shows nothing for defaultOpen and emits nothing, also after it is enabled', async () => {
      const { onOpen, set } = mountLocked(() => ({ defaultOpen: true }), lock);
      await settle();
      expect(content()).toBeNull();
      await set(null);
      expect(content()).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
    });

    // The bound `open` that counts is the one at the end of the lock. `open: undefined` and `false` are what an app that
    // does not listen leaves on the picker.
    it.each<BoundRow>([
      { name: ':open="undefined"', listens: false, opens: [undefined, undefined, undefined], result: false },
      { name: ':open="false"', listens: false, opens: [false, false, false], result: false },
      { name: ':open="true"', listens: false, opens: [true, true, true], result: true },
      { name: 'an open that goes to false during the lock', listens: true, opens: [true, false, false], result: false },
      { name: 'an open that goes to false after the lock', listens: true, opens: [true, true, false], result: false },
      { name: 'an open that comes back during the lock', listens: true, opens: [true, 'again', true], result: true },
      { name: 'an open that comes back after the lock', listens: true, opens: [true, false, true], result: true },
    ])('with $name is open afterwards: $result, and the next change by the user works', async (row) => {
      const user = userEvent.setup();
      const [before, during, after] = row.opens;
      const open = ref<unknown>(before);
      const onOpen = vi.fn();
      const listener = row.listens ? { 'onUpdate:open': onOpen } : {};
      const set = mountOpen(() => ({ open: open.value, ...listener }));
      await settle();
      if (before !== true) await user.click(trigger());
      await settle();
      expect(content()).not.toBeNull();
      await set(lock);
      expect(content()).toBeNull();
      open.value = during === 'again' ? false : during;
      await settle();
      if (during === 'again') open.value = true;
      await settle();
      expect(content()).toBeNull();
      await set(null);
      open.value = after;
      await settle();
      expect(content() !== null).toBe(row.result);
      expect(onOpen).not.toHaveBeenCalled();
      if (row.result) await user.keyboard('{Escape}');
      else await user.click(trigger());
      await settle();
      if (row.listens) expect(onOpen.mock.calls).toEqual([[!row.result]]);
      else expect(content() !== null).toBe(!row.result);
    });
  });
});
