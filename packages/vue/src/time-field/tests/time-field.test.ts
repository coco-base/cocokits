// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { TimeFieldInput, TimeFieldRoot, type FieldSegment } from '../index';
import { clock, group, hiddenInputs, hms, must, segment, shown, spinbuttons, types } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TimeField segments', () => {
  it('shows a day period for en-US and none for de-DE', async () => {
    const locale = ref('en-US');
    mountView(() => clock({ locale: locale.value }));
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(shown()).toEqual(['––', '––', 'AM']);
    locale.value = 'de-DE';
    await nextTick();
    expect(types()).toEqual(['hour', 'minute']);
  });

  it('adds the second with the granularity and drops the minute for the hour', async () => {
    const granularity = ref<'second' | 'hour'>('second');
    mountView(() => clock({ locale: 'de-DE', granularity: granularity.value }));
    expect(types()).toEqual(['hour', 'minute', 'second']);
    granularity.value = 'hour';
    await nextTick();
    expect(types()).toEqual(['hour']);
  });

  it('follows hourCycle over the locale', async () => {
    const cycle = ref<12 | 24>(24);
    mountView(() => clock({ locale: cycle.value === 24 ? 'en-US' : 'de-DE', hourCycle: cycle.value }));
    expect(types()).toEqual(['hour', 'minute']);
    cycle.value = 12;
    await nextTick();
    expect(types()).toEqual(['hour', 'minute', 'dayPeriod']);
  });

  it('reads the hour with its day period in the value text', () => {
    mountView(() => clock({ defaultValue: new Date(2026, 11, 5, 14, 35) }));
    expect(shown()).toEqual(['2', '35', 'PM']);
    expect(segment('hour').getAttribute('aria-valuetext')).toBe('2 PM');
    expect(segment('hour').getAttribute('aria-valuemax')).toBe('12');
    const period = segment('dayPeriod');
    expect(period.getAttribute('aria-valuemin')).toBe('0');
    expect(period.getAttribute('aria-valuemax')).toBe('1');
    expect(period.getAttribute('aria-valuenow')).toBe('1');
    expect(period.getAttribute('aria-valuetext')).toBe('PM');
    expect(period.hasAttribute('inputmode')).toBe(false);
  });

  it('gives every segment a unique id and the literals a counter', () => {
    mountView(() => clock({ id: 't', granularity: 'second', locale: 'de-DE' }));
    const ids = [...group().children].filter((child) => child.tagName === 'SPAN').map((child) => child.id);
    expect(ids).toEqual(['t-hour', 't-literal-1', 't-minute', 't-literal-2', 't-second']);
  });
});

describe('TimeField typing and keys', () => {
  it('types a time and emits once the field is complete', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => clock({ 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('hour'));
    await user.keyboard('0235');
    expect(shown()).toEqual(['2', '35', 'AM']);
    await user.keyboard('p');
    expect(shown()[2]).toBe('PM');
    expect(hms(onUpdate.mock.calls.at(-1)?.[0] as Date)).toBe('14:35:00');
  });

  it('sets AM on the first hour and toggles the day period with the arrows', async () => {
    const user = userEvent.setup();
    mountView(() => clock());
    await user.click(segment('hour'));
    await user.keyboard('3');
    expect(shown()[2]).toBe('AM');
    await user.click(segment('dayPeriod'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[2]).toBe('PM');
    await user.keyboard('{Backspace}');
    expect(shown()[2]).toBe('AM');
    expect(segment('dayPeriod').hasAttribute('data-placeholder')).toBe(true);
  });

  it('seeds an empty hour with 12 in a 12-hour cycle and the minute with 0', async () => {
    const user = userEvent.setup();
    mountView(() => clock());
    await user.click(segment('hour'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[0]).toBe('12');
    await user.click(segment('minute'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('00');
  });

  it('steps the minute with a larger step on Page Up and wraps', async () => {
    const user = userEvent.setup();
    mountView(() => clock({ locale: 'de-DE', defaultValue: new Date(2026, 11, 5, 10, 50) }));
    await user.click(segment('minute'));
    await user.keyboard('{PageUp}');
    expect(shown()).toEqual(['10', '05']);
    await user.keyboard('{End}');
    expect(shown()[1]).toBe('59');
  });
});

describe('TimeField value', () => {
  it('keeps the date and the hidden seconds', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      clock({ locale: 'de-DE', defaultValue: new Date(2026, 11, 5, 10, 20, 30), 'onUpdate:modelValue': onUpdate }),
    );
    await user.click(segment('minute'));
    await user.keyboard('45');
    const value = onUpdate.mock.calls.at(-1)?.[0] as Date;
    expect([value.getFullYear(), value.getDate()]).toEqual([2026, 5]);
    expect(hms(value)).toBe('10:45:30');
  });

  it('builds from null on today', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 8) });
    const user = userEvent.setup({ advanceTimers: () => undefined });
    const onUpdate = vi.fn();
    mountView(() => clock({ locale: 'de-DE', 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('hour'));
    await user.keyboard('1030');
    const value = onUpdate.mock.calls.at(-1)?.[0] as Date;
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 5, 15]);
    expect(hms(value)).toBe('10:30:00');
  });

  it('counts a time outside min and max as invalid and takes a time of day for the limits', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => [
      clock({
        locale: 'de-DE',
        defaultValue: new Date(2026, 11, 5, 10, 0),
        min: '09:00',
        max: '17:00',
        'onUpdate:modelValue': onUpdate,
      }),
      h('button', { type: 'button' }, 'out'),
    ]);
    await user.click(segment('hour'));
    await user.keyboard('18');
    expect(hms(onUpdate.mock.calls.at(-1)?.[0] as Date)).toBe('18:00:00');
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-invalid')).toBe(true);
  });

  it('emits nothing for a value written from outside', async () => {
    const onUpdate = vi.fn();
    const value = ref<Date | null>(null);
    mountView(() => clock({ modelValue: value.value, 'onUpdate:modelValue': onUpdate }));
    value.value = new Date(2026, 11, 5, 14, 35);
    await nextTick();
    expect(shown()).toEqual(['2', '35', 'PM']);
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('TimeField forms', () => {
  it('holds HH:mm, or HH:mm:ss with seconds, and an empty text for null', () => {
    const date = new Date(2026, 11, 5, 14, 35, 20);
    mountView(() => [
      clock({ name: 'a', defaultValue: date }),
      clock({ name: 'b', granularity: 'second', defaultValue: date, 'aria-label': 'Second' }),
      clock({ name: 'c', 'aria-label': 'Empty' }),
    ]);
    expect(hiddenInputs().map((input) => input.value)).toEqual(['14:35', '14:35:20', '']);
  });

  it('is the last element child of the root', () => {
    mountView(() => clock({ name: 't' }));
    expect(group().lastElementChild).toBe(hiddenInputs()[0]);
  });
});

describe('TimeField parts', () => {
  it('exposes focus() and reset()', async () => {
    const field = ref<{ focus: () => void; reset: () => void } | null>(null);
    mountView(() => clock({ ref: field }));
    await nextTick();
    field.value?.focus();
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expect(typeof field.value?.reset).toBe('function');
  });

  it('renders the slot with the inputs', () => {
    mountView(() =>
      h(
        TimeFieldRoot,
        { 'aria-label': 'Start', locale: 'de-DE', defaultValue: new Date(2026, 11, 5, 9, 5) },
        {
          default: ({ segments }: { segments: readonly FieldSegment[] }) =>
            segments.map((item) => h(TimeFieldInput, { key: item.id, segment: item, class: 'mine' })),
        },
      ),
    );
    expect(document.querySelectorAll('.mine.cck-time-field__segment')).toHaveLength(3);
  });

  it('always renders a span for an input: it takes no `as`', () => {
    mountView(() => clock({ locale: 'en-US' }));
    const tags = [...group().children].map((child) => child.tagName);
    expect(tags.filter((tag) => tag !== 'INPUT')).toEqual(['SPAN', 'SPAN', 'SPAN', 'SPAN', 'SPAN']);
  });

  it('throws a named error for an input outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() =>
      mountView(() =>
        h(TimeFieldInput, { segment: { id: 'h', type: 'hour', text: '1', isPlaceholder: false, isEditable: true } }),
      ),
    ).toThrow('TimeFieldInput must be used inside its field root.');
    expect(must(true)).toBe(true);
  });
});

describe('TimeField slot', () => {
  const props = { 'aria-label': 'Start', locale: 'en-US', id: 't', defaultValue: new Date(2026, 11, 5, 14, 35) };
  const markup = (): string[] => [...group().querySelectorAll('[data-type]')].map((element) => element.outerHTML);

  it('renders the same segments, ids and ARIA through the slot, with exactly five keys on each item', () => {
    mountView(() => h(TimeFieldRoot, props));
    const own = markup();
    cleanup();
    const keys: string[][] = [];
    mountView(() =>
      h(TimeFieldRoot, props, {
        default: ({ segments }: { segments: readonly FieldSegment[] }) =>
          segments.map((item) => {
            keys.push(Object.keys(item).sort());
            return h(TimeFieldInput, { key: item.id, segment: item });
          }),
      }),
    );
    expect(own).toHaveLength(5);
    expect(markup()).toEqual(own);
    expect(keys).toEqual(Array<string[]>(5).fill(['id', 'isEditable', 'isPlaceholder', 'text', 'type']));
  });

  it("shows the text of an input's own slot in place of the segment text", () => {
    mountView(() =>
      h(TimeFieldRoot, props, {
        default: ({ segments }: { segments: readonly FieldSegment[] }) =>
          segments.map((item) => h(TimeFieldInput, { key: item.id, segment: item }, () => `<${item.type}>`)),
      }),
    );
    expect(markup()).toHaveLength(5);
    expect([...group().querySelectorAll('[data-type]')].map((element) => element.textContent)).toEqual([
      '<hour>',
      '<literal>',
      '<minute>',
      '<literal>',
      '<dayPeriod>',
    ]);
  });
});
