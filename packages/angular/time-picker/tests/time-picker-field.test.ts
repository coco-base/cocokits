import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { segment, stubOverlay } from './fixtures';
import { at, parts, renderPicker, type PickerHost } from './harness';

beforeEach(() => {
  stubOverlay();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 7, 12, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

type Unit = 'hour' | 'minute' | 'dayPeriod';
const EMPTY = ['––', '––', 'AM'];

interface FieldRow {
  readonly name: string;
  readonly start?: Date;
  readonly set?: (host: PickerHost) => void;
  /** The segment the keys start on. */
  readonly on: Unit;
  readonly keys: string;
  /** The texts of hour, minute and day period afterwards. */
  readonly texts: readonly string[];
  /** The value afterwards. */
  readonly value: string | null;
  /** How many changes were emitted. */
  readonly emits: number;
  readonly focus?: Unit;
}

const value = at(14, 35);
const kept = '5 14:35:0.0';

/** The start-state table, the typing rules and the keyboard rows of the Time field, read from the picker. */
const rows: readonly FieldRow[] = [
  { name: 'empty: one unit keeps null', on: 'hour', keys: '2', texts: ['2', '––', 'AM'], value: null, emits: 0 },
  {
    name: 'incomplete: the last unit emits',
    on: 'hour',
    keys: '230',
    texts: ['2', '30', 'AM'],
    value: '7 2:30:0.0',
    emits: 2,
  },
  {
    name: 'complete: a change emits',
    start: value,
    on: 'minute',
    keys: '{ArrowUp}',
    texts: ['2', '36', 'PM'],
    value: '5 14:36:0.0',
    emits: 1,
  },
  {
    name: 'Backspace on 59 leaves 5',
    start: at(14, 59),
    on: 'minute',
    keys: '{Backspace}',
    texts: ['2', '5', 'PM'],
    value: '5 14:5:0.0',
    emits: 1,
  },
  {
    name: 'a second Backspace empties and keeps the value',
    start: at(14, 59),
    on: 'minute',
    keys: '{Backspace}{Backspace}',
    texts: ['2', '––', 'PM'],
    value: '5 14:5:0.0',
    emits: 1,
  },
  {
    name: 'the emptied unit gets a value',
    start: value,
    on: 'minute',
    keys: '{Delete}{Delete}{ArrowUp}',
    texts: ['2', '00', 'PM'],
    value: '5 14:0:0.0',
    emits: 2,
  },
  {
    name: 'typed digits combine',
    start: value,
    on: 'minute',
    keys: '41',
    texts: ['2', '41', 'PM'],
    value: '5 14:41:0.0',
    emits: 2,
    focus: 'dayPeriod',
  },
  {
    name: 'a digit above the limit restarts',
    start: value,
    on: 'hour',
    keys: '19',
    texts: ['9', '35', 'PM'],
    value: '5 21:35:0.0',
    emits: 2,
    focus: 'minute',
  },
  {
    name: 'a leading zero waits',
    start: value,
    on: 'hour',
    keys: '05',
    texts: ['5', '35', 'PM'],
    value: '5 17:35:0.0',
    emits: 1,
    focus: 'minute',
  },
  {
    name: 'ArrowUp wraps',
    start: at(14, 59),
    on: 'minute',
    keys: '{ArrowUp}',
    texts: ['2', '00', 'PM'],
    value: '5 14:0:0.0',
    emits: 1,
  },
  {
    name: 'ArrowDown steps down',
    start: value,
    on: 'hour',
    keys: '{ArrowDown}',
    texts: ['1', '35', 'PM'],
    value: '5 13:35:0.0',
    emits: 1,
  },
  {
    name: 'ArrowUp seeds an empty unit',
    on: 'hour',
    keys: '{ArrowUp}',
    texts: ['12', '––', 'AM'],
    value: null,
    emits: 0,
  },
  {
    name: 'PageUp on the minute',
    start: value,
    on: 'minute',
    keys: '{PageUp}',
    texts: ['2', '50', 'PM'],
    value: '5 14:50:0.0',
    emits: 1,
  },
  {
    name: 'PageDown on the hour',
    start: value,
    on: 'hour',
    keys: '{PageDown}',
    texts: ['12', '35', 'PM'],
    value: '5 12:35:0.0',
    emits: 1,
  },
  {
    name: 'Home gives the minimum',
    start: value,
    on: 'minute',
    keys: '{Home}',
    texts: ['2', '00', 'PM'],
    value: '5 14:0:0.0',
    emits: 1,
  },
  {
    name: 'End gives the maximum',
    start: value,
    on: 'minute',
    keys: '{End}',
    texts: ['2', '59', 'PM'],
    value: '5 14:59:0.0',
    emits: 1,
  },
  {
    name: 'a letter sets the day period',
    start: value,
    on: 'dayPeriod',
    keys: 'a',
    texts: ['2', '35', 'AM'],
    value: '5 2:35:0.0',
    emits: 1,
  },
  {
    name: 'ArrowUp toggles the day period',
    start: value,
    on: 'dayPeriod',
    keys: '{ArrowUp}',
    texts: ['2', '35', 'AM'],
    value: '5 2:35:0.0',
    emits: 1,
  },
  {
    name: 'ArrowRight moves on',
    start: value,
    on: 'hour',
    keys: '{ArrowRight}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
    focus: 'minute',
  },
  {
    name: 'ArrowLeft moves back',
    start: value,
    on: 'minute',
    keys: '{ArrowLeft}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
    focus: 'hour',
  },
  {
    name: 'ArrowRight stays on the last',
    start: value,
    on: 'dayPeriod',
    keys: '{ArrowRight}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
    focus: 'dayPeriod',
  },
  {
    name: 'Backspace on an empty unit moves back',
    on: 'minute',
    keys: '{Backspace}',
    texts: EMPTY,
    value: null,
    emits: 0,
    focus: 'hour',
  },
  {
    name: 'Enter does nothing',
    start: value,
    on: 'hour',
    keys: '{Enter}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
    focus: 'hour',
  },
  {
    name: 'disabled takes no key',
    start: value,
    set: (host) => {
      host.disabled.set(true);
    },
    on: 'hour',
    keys: '{ArrowUp}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
  },
  {
    name: 'read only takes no edit',
    start: value,
    set: (host) => {
      host.readonly.set(true);
    },
    on: 'hour',
    keys: '{ArrowUp}{ArrowRight}',
    texts: ['2', '35', 'PM'],
    value: kept,
    emits: 0,
    focus: 'minute',
  },
];

const texts = (): string[] =>
  Array.from(document.querySelectorAll('.cck-time-picker__segment:not([data-type="literal"])')).map(
    (element) => element.textContent,
  );
const segmentOf = (unit: string): HTMLElement =>
  document.querySelector<HTMLElement>(`.cck-time-picker__segment[data-type="${unit}"]`) ?? segment(unit);

describe('Time picker segments behave as the Time field', () => {
  it.each(rows)('$name', async ({ start, set, on, keys, texts: expected, value: after, emits, focus }) => {
    const picker = await renderPicker((host) => {
      host.value.set(start ?? null);
      set?.(host);
    });
    segmentOf(on).focus();
    await picker.user.keyboard(keys);
    await picker.fixture.whenStable();
    expect(texts()).toEqual(expected);
    expect(parts(picker.host.value())).toBe(after);
    expect(picker.host.changes).toHaveLength(emits);
    if (focus !== undefined) expect(document.activeElement).toBe(segmentOf(focus));
  });

  it('shows a value written from outside, and empties on null', async () => {
    const picker = await renderPicker();
    picker.host.value.set(value);
    await picker.fixture.whenStable();
    expect(texts()).toEqual(['2', '35', 'PM']);
    picker.host.value.set(null);
    await picker.fixture.whenStable();
    expect(texts()).toEqual(EMPTY);
    expect(picker.host.changes).toEqual([]);
  });

  it('emits null when every segment of a value is emptied', async () => {
    const picker = await renderPicker((host) => {
      host.value.set(at(14, 5));
    });
    segmentOf('hour').focus();
    await picker.user.keyboard('{Backspace}');
    segmentOf('minute').focus();
    await picker.user.keyboard('{Backspace}');
    segmentOf('dayPeriod').focus();
    await picker.user.keyboard('{Backspace}');
    expect(picker.host.value()).toBeNull();
    expect(picker.host.changes.at(-1)?.value).toBeNull();
  });

  it.each([
    {
      name: 'shows the value again after an incomplete edit',
      start: value,
      keys: '{Backspace}{Backspace}',
      expected: ['2', '03', 'PM'],
    },
    { name: 'keeps the typed units without a value', start: undefined, keys: '2', expected: ['2', '––', 'AM'] },
  ])('on leaving, $name', async ({ start, keys, expected }) => {
    const picker = await renderPicker((host) => {
      host.value.set(start ?? null);
    });
    segmentOf(start ? 'minute' : 'hour').focus();
    await picker.user.keyboard(keys);
    segmentOf('hour').blur();
    (document.activeElement as HTMLElement).blur();
    await vi.waitFor(() => {
      expect(texts()).toEqual(expected);
    });
  });
});
