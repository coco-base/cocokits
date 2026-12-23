// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarGrid, CalendarHeader, CalendarHeading } from '../../calendar';
import { PopoverClose } from '../../popover';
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
import { content, dayButton, mountView, root, settle, stubTopLayer, trigger, ymd } from './fixtures';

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

  it('renders the text and the id of each of two literals through the Field slot', () => {
    const given: string[] = [];
    mountView(() =>
      h(DatePickerRoot, rootProps, () =>
        h(DatePickerField, null, {
          default: ({ segments }: { segments: readonly FieldSegment[] }) =>
            segments
              .filter((item) => item.type === 'literal')
              .map((item, index) => {
                given[index] = item.id;
                return h(DatePickerInput, { key: item.id, segment: { ...item, text: `<${String(index)}>` } });
              }),
        }),
      ),
    );
    const literals = [...document.querySelectorAll('[data-type="literal"]')];
    expect(literals.map((element) => element.textContent)).toEqual(['<0>', '<1>']);
    expect(literals.map((element) => element.id)).toEqual(given);
    expect(new Set(given).size).toBe(2);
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
