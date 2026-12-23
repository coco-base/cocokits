import { createTime, toTime } from '@cocokits/cdk/date';
import { describe, expect, it } from 'vitest';
import { generateTimeOptions } from '../index';
import { event, opened, picker, partsOf, run } from './fixtures';

const label = (time: { hour: number; minute: number }): string =>
  `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;
const texts = (state: ReturnType<typeof picker>): string[] => state.items.map((item) => item.label ?? '');

describe('generateTimeOptions', () => {
  it('lists every interval from min to max, both included', () => {
    const items = generateTimeOptions(createTime(9), createTime(12), 900, label);
    expect(items).toHaveLength(13);
    expect(items[0]?.label).toBe('09:00');
    expect(items.at(-1)?.label).toBe('12:00');
  });

  it('stops before max when the step does not land on it', () => {
    const items = generateTimeOptions(createTime(0), createTime(23, 59), 1800, label);
    expect(items).toHaveLength(48);
    expect(items.at(-1)?.label).toBe('23:30');
  });

  it('lists the one option at max when min is after max', () => {
    const items = generateTimeOptions(createTime(17), createTime(9), 1800, label);
    expect(items.map((item) => item.label)).toEqual(['09:00']);
  });

  it('gives each option a unique id-safe key and its time', () => {
    const items = generateTimeOptions(createTime(9), createTime(10), 1800, label);
    expect(items.map((item) => item.key)).toEqual(['09-00-00', '09-30-00', '10-00-00']);
    expect(items[1]?.value.compare(createTime(9, 30))).toBe(0);
  });

  it('steps by seconds', () => {
    expect(generateTimeOptions(createTime(9), createTime(9, 1), 30, label)).toHaveLength(3);
  });
});

describe('the list of a picker', () => {
  it('has 48 options from 00:00 to 23:30 with no bounds and no interval', () => {
    const state = opened({ locale: 'de-DE' });
    expect(state.items).toHaveLength(48);
    expect(texts(state)[0]).toBe('00:00');
    expect(texts(state).at(-1)).toBe('23:30');
  });

  it('follows min, max and the instance interval', () => {
    const state = opened({ min: '09:00', max: '12:00', interval: '15m', locale: 'de-DE' });
    expect(state.items).toHaveLength(13);
  });

  it('takes min and max as a Date, a time text or a time text with seconds', () => {
    expect(opened({ min: new Date(2026, 0, 1, 9, 0), max: '10:30:00' }).items).toHaveLength(4);
  });

  it('puts the one option at max when min is after max', () => {
    const state = opened({ min: '17:00', max: '09:00', locale: 'de-DE' });
    expect(texts(state)).toEqual(['09:00']);
  });

  it.each<{ interval: unknown; fallbackInterval: unknown; seconds: number }>([
    { interval: undefined, fallbackInterval: undefined, seconds: 30 * 60 },
    { interval: 0, fallbackInterval: undefined, seconds: 30 * 60 },
    { interval: 'abc', fallbackInterval: undefined, seconds: 30 * 60 },
    { interval: 0, fallbackInterval: '1h', seconds: 3600 },
    { interval: -3, fallbackInterval: 20, seconds: 1200 },
    { interval: '15m', fallbackInterval: 20, seconds: 900 },
    { interval: undefined, fallbackInterval: '45', seconds: 2700 },
  ])('resolves interval $interval with fallback $fallbackInterval to $seconds seconds', (row) => {
    const { interval, fallbackInterval, seconds } = row;
    const state = opened({ interval, fallbackInterval, min: '00:00', max: '03:00' } as never);
    const second = state.items[1]?.value;
    expect(second === undefined ? 0 : second.hour * 3600 + second.minute * 60 + second.second).toBe(seconds);
  });

  it('labels the options in the locale, hour cycle and digits', () => {
    expect(texts(opened({ locale: 'en-US' })).slice(18, 20)).toEqual(['9:00 AM', '9:30 AM']);
    expect(texts(opened({ locale: 'en-US', hourCycle: 24 }))[19]).toBe('09:30');
    expect(texts(opened({ locale: 'de-DE' }))[19]).toBe('09:30');
    expect(texts(opened({ locale: 'fa-IR' }))[19]).toMatch(/^[۰-۹]{2}:[۰-۹]{2}$/);
  });

  it('adds the seconds at granularity second', () => {
    const state = opened({ locale: 'de-DE', granularity: 'second', min: '09:00', max: '09:30' });
    expect(texts(state)[1]).toBe('09:30:00');
  });

  it('shows the given options in the given order and ignores interval, min and max', () => {
    const state = opened({
      locale: 'de-DE',
      interval: '15m',
      min: '08:00',
      options: [
        { value: '14:00', label: 'Afternoon' },
        { value: new Date(2026, 0, 1, 9, 30), label: 'Morning' },
        { value: '18:15:30', label: 'Evening' },
      ],
    });
    expect(texts(state)).toEqual(['Afternoon', 'Morning', 'Evening']);
    expect(state.items.map((item) => item.value.compare(toTime(new Date(2026, 0, 1, 9, 30))) === 0)).toEqual([
      false,
      true,
      false,
    ]);
    expect(state.items[2]?.value.second).toBe(30);
  });

  it('keeps two options of the same time and gives each its own key', () => {
    const state = opened({
      options: [
        { value: '09:00', label: 'A' },
        { value: '09:00', label: 'B' },
      ],
    });
    expect(new Set(state.items.map((item) => item.key)).size).toBe(2);
  });

  it('drops an option whose time is not a time', () => {
    const state = opened({
      options: [
        { value: 'soon', label: 'No' },
        { value: new Date(Number.NaN), label: 'No' },
        { value: '25:00', label: 'No' },
        { value: '09:00', label: 'Yes' },
      ],
    });
    expect(texts(state)).toEqual(['Yes']);
  });
});

describe('optionConfig', () => {
  it('disables an option and gets a Date on the day of the value with zero below the granularity', () => {
    const seen: Date[] = [];
    const state = opened({
      value: new Date(2026, 11, 5, 14, 35, 20),
      min: '09:00',
      max: '10:00',
      optionConfig: ({ value, label }) => {
        seen.push(value);
        return { disabled: label.startsWith('09:30') };
      },
      locale: 'de-DE',
    });
    expect(state.items.map((item) => item.disabled === true)).toEqual([false, true, false]);
    expect(seen[0]).toEqual(new Date(2026, 11, 5, 9, 0, 0, 0));
    expect(seen[1]).toEqual(new Date(2026, 11, 5, 9, 30, 0, 0));
  });

  it('uses today while the value is empty, and the hour only at granularity hour', () => {
    const seen: Date[] = [];
    opened({
      granularity: 'hour',
      min: '09:30',
      max: '09:30',
      optionConfig: ({ value }) => {
        seen.push(value);
        return {};
      },
    });
    expect(seen).toEqual([new Date(2026, 11, 5, 9, 0, 0, 0)]);
  });

  it('keeps the seconds at granularity second', () => {
    const seen: Date[] = [];
    opened({
      granularity: 'second',
      options: [{ value: '09:30:15', label: 'x' }],
      optionConfig: ({ value }) => {
        seen.push(value);
        return {};
      },
    });
    expect(seen).toEqual([new Date(2026, 11, 5, 9, 30, 15, 0)]);
  });
});

describe('optionConfig on a year below 100', () => {
  it('gets the day of the value, not one in the 1900s', () => {
    const value = new Date(2026, 2, 9, 14, 35, 20, 7);
    value.setFullYear(20);
    const seen: Date[] = [];
    opened({ value, min: '09:30', max: '09:30', optionConfig: ({ value: date }) => (seen.push(date), {}) });
    const expected = new Date(value.getTime());
    expected.setHours(9, 30, 0, 0);
    expect(seen.map((date) => date.getFullYear())).toEqual([20]);
    expect(seen).toEqual([expected]);
  });
});

/** F2: the list is built when it opens, so a closed picker asks the config nothing. */
describe('when the list is built', () => {
  const counting = (extra: Parameters<typeof picker>[0] = {}) => {
    let calls = 0;
    const props = {
      locale: 'de-DE',
      min: '09:00',
      max: '10:00',
      optionConfig: () => {
        calls += 1;
        return {};
      },
      ...extra,
    };
    return { props, calls: () => calls };
  };

  it('not while closed: no config call and no option, for the state and every prop', () => {
    const { props, calls } = counting();
    const state = picker(props);
    const { parts } = partsOf(state);
    expect(parts.trigger['aria-activedescendant']).toBeUndefined();
    expect(state.items).toEqual([]);
    expect(calls()).toBe(0);
  });

  it('once when a press opens it', () => {
    const { props, calls } = counting();
    const result = run(picker(props), { type: 'TRIGGER.CLICK', event });
    expect(result?.highlight).toBe('09-00-00');
    expect(calls()).toBe(3);
  });

  it('once per open state, and again after a dependency changes while open', () => {
    const { props, calls } = counting();
    const state = opened(props);
    expect(state.items).toHaveLength(3);
    expect(state.listItems()).toBe(state.items);
    expect(calls()).toBe(3);
    expect(opened({ ...props, max: '10:30' }).items).toHaveLength(4);
    expect(calls()).toBe(7);
  });

  it('while closed with the list still in the document (exit animation)', () => {
    expect(picker(counting().props, { mounted: true }).items).toHaveLength(3);
  });

  it('survives a copy of the closed state, without building', () => {
    const { props, calls } = counting();
    const copy = { ...picker(props) };
    expect(calls()).toBe(0);
    expect(copy.listItems()).toHaveLength(3);
  });

  it('keeps the development messages of a closed picker', () => {
    expect(picker({ interval: '30s' }).diagnostics.map((entry) => entry.level)).toEqual(['warning']);
    expect(picker({ options: [] }).diagnostics.map((entry) => entry.level)).toEqual(['error']);
  });
});

describe('the selected option', () => {
  const selected = (props: Parameters<typeof picker>[0], granularity?: 'hour' | 'minute' | 'second') => {
    const state = opened({ locale: 'de-DE', ...props, ...(granularity ? { granularity } : {}) });
    return state.items.find((item) => state.isItemEqual(item.value, state.value ?? createTime(99)))?.label;
  };
  const value = new Date(2026, 11, 5, 9, 30, 45);

  it.each<{ granularity: 'hour' | 'minute' | 'second'; expected: string | undefined }>([
    { granularity: 'minute', expected: '09:30' },
    { granularity: 'hour', expected: '09:00' },
    { granularity: 'second', expected: undefined },
  ])('is $expected at $granularity granularity', ({ granularity, expected }) => {
    expect(selected({ value }, granularity)).toBe(expected);
  });

  it('is none for a null value', () => {
    expect(opened({}).value).toBeNull();
  });
});
