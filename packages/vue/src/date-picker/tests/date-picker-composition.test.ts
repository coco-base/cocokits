// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarRoot } from '../../calendar';
import { PopoverClose, PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover';
import { TimeFieldRoot } from '../../time-field';
import {
  DatePickerCalendar,
  DatePickerContent,
  DatePickerField,
  DatePickerInput,
  DatePickerRoot,
  DatePickerSeparator,
  DatePickerTrigger,
  DatePickerTriggerIcon,
  DateRangePickerRoot,
  type FieldSegment,
} from '../index';
import {
  content,
  dayButton,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  stubTopLayer,
  trigger,
  ymd,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The markup of the root, with the generated ids made equal. */
const markup = (): string => root().outerHTML.replace(/v-\d+/g, 'ID');
const popup = (): string => (content()?.outerHTML ?? '').replace(/v-\d+/g, 'ID');
const rootProps = { 'aria-label': 'Visit', locale: 'en-US', defaultValue: '2026-12-05' };

describe('DatePicker composition', () => {
  it('renders the same DOM when every part is written out, closed and open', async () => {
    const user = userEvent.setup();
    const one = mountView(() => h(DatePickerRoot, rootProps));
    const alone = markup();
    await user.click(trigger());
    await settle();
    const aloneOpen = popup();
    one.unmount();
    cleanup();
    mountView(() =>
      h(DatePickerRoot, rootProps, () => [
        h(DatePickerField),
        h(DatePickerTrigger, null, () => h(DatePickerTriggerIcon)),
        h(DatePickerContent, null, () => h(DatePickerCalendar)),
      ]),
    );
    expect(markup()).toBe(alone);
    await user.click(trigger());
    await settle();
    expect(popup()).toBe(aloneOpen);
  });

  it('renders the same DOM for a range picker with the parts written out', () => {
    const props = { 'aria-label': 'Trip', locale: 'en-US' };
    const one = mountView(() => h(DateRangePickerRoot, props));
    const alone = markup();
    one.unmount();
    cleanup();
    mountView(() =>
      h(DateRangePickerRoot, props, () => [
        h(DatePickerField, { position: 'start' }),
        h(DatePickerSeparator),
        h(DatePickerField, { position: 'end' }),
        h(DatePickerTrigger),
        h(DatePickerContent),
      ]),
    );
    expect(markup()).toBe(alone);
  });

  it('gives the Field slot one item for each segment and lays them out with DatePickerInput', () => {
    const seen: string[] = [];
    mountView(() =>
      h(DatePickerRoot, rootProps, () =>
        h(DatePickerField, null, {
          default: ({ segments }: { segments: readonly FieldSegment[] }) =>
            segments.map((item) => {
              seen.push(item.type);
              return h(DatePickerInput, { segment: item, key: item.id });
            }),
        }),
      ),
    );
    expect(seen.slice(0, 5)).toEqual(['month', 'literal', 'day', 'literal', 'year']);
    expect(document.querySelectorAll('.cck-date-picker__segment')).toHaveLength(5);
  });

  const slotted = (position?: 'start' | 'end'): VNode =>
    h(DatePickerField, position === undefined ? null : { position }, {
      default: ({ segments }: { segments: readonly FieldSegment[] }) =>
        segments.map((item) => h(DatePickerInput, { key: item.id, segment: item })),
    });

  it.each([
    {
      name: 'the single picker',
      component: DatePickerRoot as Component,
      props: { ...rootProps, id: 'one' },
      parts: (): VNode[] => [
        slotted(),
        h(DatePickerTrigger, null, () => h(DatePickerTriggerIcon)),
        h(DatePickerContent, null, () => h(DatePickerCalendar)),
      ],
    },
    {
      name: 'both sides of the range picker',
      component: DateRangePickerRoot as Component,
      props: {
        'aria-label': 'Trip',
        locale: 'en-US',
        id: 'two',
        defaultValue: { start: '2026-12-05', end: '2026-12-09' },
      },
      parts: (): VNode[] => [
        slotted('start'),
        h(DatePickerSeparator),
        slotted('end'),
        h(DatePickerTrigger),
        h(DatePickerContent),
      ],
    },
  ])('gives the same DOM with DatePickerInput over the Field slot: $name', ({ component, props, parts }) => {
    const one = mountView(() => h(component, props));
    const alone = markup();
    one.unmount();
    cleanup();
    mountView(() => h(component, props, parts));
    expect(markup()).toBe(alone);
  });

  it('gives each slot item exactly the five keys, and the own slot of the Input replaces the text', () => {
    const keys: string[][] = [];
    mountView(() =>
      h(DatePickerRoot, rootProps, () =>
        h(DatePickerField, null, {
          default: ({ segments }: { segments: readonly FieldSegment[] }) =>
            segments.map((item, index) => {
              keys[index] = Object.keys(item).sort();
              return h(DatePickerInput, { key: item.id, segment: item }, () => `<${String(index)}>`);
            }),
        }),
      ),
    );
    expect(keys).toHaveLength(5);
    for (const names of keys) expect(names).toEqual(['id', 'isEditable', 'isPlaceholder', 'text', 'type']);
    const texts = [...document.querySelectorAll('.cck-date-picker__segment')].map((element) => element.textContent);
    expect(texts).toEqual(['<0>', '<1>', '<2>', '<3>', '<4>']);
  });

  it('keeps the behaviour of a trigger written with asChild', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US' }, () => [
        h(DatePickerField),
        h(DatePickerTrigger, { asChild: true }, () => h('button', { 'data-own': 'yes' }, 'Open')),
        h(DatePickerContent),
      ]),
    );
    const button = screen.getByText('Open');
    expect(button.getAttribute('data-own')).toBe('yes');
    expect(button.classList.contains('cck-date-picker__trigger')).toBe(true);
    await user.click(button);
    await settle();
    expect(content()).not.toBeNull();
  });

  it('closes with a PopoverClose in the content, which comes after the calendar', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US', closeOnSelect: false }, () => [
        h(DatePickerField),
        h(DatePickerTrigger),
        h(DatePickerContent, null, () => [h(DatePickerCalendar), h(PopoverClose, null, () => 'Done')]),
      ]),
    );
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar')?.nextElementSibling?.textContent).toBe('Done');
    await user.click(screen.getByText('Done'));
    await settle();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('draws the calendar parts the author writes inside the picker calendar', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(DatePickerRoot, rootProps, () => [
        h(DatePickerField),
        h(DatePickerTrigger),
        h(DatePickerContent, null, () =>
          h(DatePickerCalendar, null, () => [h(CalendarHeader, null, () => h(CalendarHeading)), h(CalendarGrid)]),
        ),
      ]),
    );
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar__prev-trigger')).toBeNull();
    expect(document.querySelector('.cck-calendar__heading')).not.toBeNull();
  });

  it('keeps the time on a day pick and the day on a time edit, with a Time field on one value', async () => {
    const user = userEvent.setup();
    const value = ref<Date | null>(new Date(2026, 11, 5, 14, 35));
    const set = (next: Date | null): void => {
      value.value = next;
    };
    mountView(() => [
      h(DatePickerRoot, {
        'aria-label': 'Day',
        locale: 'en-US',
        modelValue: value.value,
        'onUpdate:modelValue': set,
      }),
      h(TimeFieldRoot, {
        'aria-label': 'Time',
        locale: 'en-US',
        hourCycle: 24,
        modelValue: value.value,
        'onUpdate:modelValue': set,
      }),
    ]);
    const text = (): string =>
      value.value === null
        ? 'none'
        : `${ymd(value.value) ?? ''} ${String(value.value.getHours())}:${String(value.value.getMinutes())}`;
    await user.click(trigger());
    await settle();
    await user.click(dayButton('2026-12-10'));
    expect(text()).toBe('2026-12-10 14:35');
    screen.getByRole('spinbutton', { name: /^hour/i }).focus();
    await user.keyboard('{ArrowUp}');
    expect(text()).toBe('2026-12-10 15:35');
  });
});

const pickers = [
  { kind: 'a Date picker', make: picker, value: '2026-12-05', side: undefined },
  { kind: 'a range picker', make: rangePicker, value: { start: '2026-12-05', end: '2026-12-09' }, side: 'Start date' },
];
type User = ReturnType<typeof userEvent.setup>;

describe.each(pickers)('$kind inside a Popover', ({ make, value, side }) => {
  const outer = (): HTMLElement | null => document.querySelector<HTMLElement>('[aria-label="Filters"]');

  it.each([
    {
      way: 'a press on the trigger',
      open: async (user: User) => {
        await user.click(trigger());
      },
    },
    {
      way: 'Enter on the trigger',
      open: async (user: User) => {
        trigger().focus();
        await user.keyboard('{Enter}');
      },
    },
    {
      way: 'Alt+ArrowDown in a segment',
      open: async (user: User) => {
        segment('day', side).focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
  ])('opens by $way with the focus on a day, and the outer Popover stays open', async ({ open }) => {
    const user = userEvent.setup();
    const onOuter = vi.fn();
    mountView(() =>
      h(PopoverRoot, { 'onUpdate:open': onOuter }, () => [
        h(PopoverTrigger, null, () => 'Filter'),
        h(PopoverContent, { 'aria-label': 'Filters' }, () => make({ defaultValue: value })),
      ]),
    );
    await user.click(screen.getByText('Filter'));
    await settle();
    expect(outer()).not.toBeNull();
    onOuter.mockClear();
    await open(user);
    await settle();
    expect(content()).not.toBeNull();
    expect(outer()).not.toBeNull();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
    await user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    expect(outer()).not.toBeNull();
    expect(onOuter).not.toHaveBeenCalled();
    // A pick closes the calendar only.
    await open(user);
    await settle();
    await user.click(dayButton('2026-12-10'));
    if (side !== undefined) await user.click(dayButton('2026-12-11'));
    await settle();
    expect(content()).toBeNull();
    expect(outer()).not.toBeNull();
    expect(onOuter).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await settle();
    expect(outer()).toBeNull();
    expect(onOuter.mock.calls).toEqual([[false]]);
  });
});

describe.each(pickers)('the open focus of $kind', ({ make, value, side }) => {
  const mountContent = (props: Record<string, unknown>, inner?: () => VNode[]): void => {
    mountView(() =>
      make({ defaultValue: value }, () => [
        h(DatePickerField),
        ...(side === undefined ? [] : [h(DatePickerField, { position: 'end' })]),
        h(DatePickerTrigger),
        h(DatePickerContent, props, inner),
      ]),
    );
  };

  it('goes to the day at each opening with forceMount, and not when the page loads', async () => {
    const user = userEvent.setup();
    mountContent({ forceMount: true });
    await settle();
    expect(content()).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
    for (const opening of ['first', 'second']) {
      await user.click(trigger());
      await settle();
      expect(document.activeElement, opening).toBe(dayButton('2026-12-05'));
      await user.keyboard('{Escape}');
      await settle();
      expect(document.activeElement, opening).toBe(trigger());
    }
  });

  it('stays where an author who prevents openAutoFocus puts it', async () => {
    const user = userEvent.setup();
    const onOpenAutoFocus = (event: Event): void => {
      event.preventDefault();
      screen.getByText('Mine').focus();
    };
    mountContent({ onOpenAutoFocus }, () => [h(DatePickerCalendar), h('button', null, 'Mine')]);
    await user.click(trigger());
    await settle();
    expect(document.activeElement).toBe(screen.getByText('Mine'));
  });

  it('does not move to a day when an author prevents openAutoFocus and moves nothing', async () => {
    const user = userEvent.setup();
    mountContent({
      onOpenAutoFocus: (event: Event) => {
        event.preventDefault();
      },
    });
    await user.click(trigger());
    await settle();
    expect(content()).not.toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('goes to the day of a calendar that the author writes in the content', async () => {
    const user = userEvent.setup();
    mountContent({}, () => [h('button', null, 'First'), h(CalendarRoot, { defaultValue: '2026-12-10' })]);
    await user.click(trigger());
    await settle();
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
  });

  it('goes to the first control when the calendar has no grid', async () => {
    const user = userEvent.setup();
    mountContent({}, () => [h(DatePickerCalendar, null, () => h('button', null, 'First')), h('button', null, 'Last')]);
    await user.click(trigger());
    await settle();
    expect(document.activeElement).toBe(screen.getByText('First'));
  });

  it('goes to the first control when the content has no calendar', async () => {
    const user = userEvent.setup();
    mountContent({}, () => [h('button', null, 'First'), h('button', null, 'Last')]);
    await user.click(trigger());
    await settle();
    expect(document.activeElement).toBe(screen.getByText('First'));
  });
});
