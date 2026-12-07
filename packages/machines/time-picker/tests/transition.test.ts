import { describe, expect, it } from 'vitest';
import type { TimePickerEvent, TimePickerProps, TimePickerState } from '../index';
import { TODAY, event, opened, picker, run } from './fixtures';

/** 09:00 to 11:00 every 30 minutes, 24-hour; the first and the last are disabled. */
const base: Partial<TimePickerProps> = {
  locale: 'de-DE',
  min: '09:00',
  max: '11:00',
  optionConfig: ({ label }) => ({ disabled: label === '09:00' || label === '11:00' }),
};
const keyOf = (time: string): string => `${time.replace(':', '-')}-00`;
const withHighlight = (props: Partial<TimePickerProps> = {}, highlighted = keyOf('09:30')): TimePickerState =>
  opened({ ...base, ...props }, { highlighted });

const click: TimePickerEvent = { type: 'TRIGGER.CLICK', event };
const choose: TimePickerEvent = { type: 'LIST.CHOOSE', event };

describe('opening', () => {
  it('opens on the first enabled option when nothing is selected', () => {
    expect(run(picker(base), click)).toEqual({
      open: { open: true, reason: 'trigger' },
      highlight: keyOf('09:30'),
      reveal: true,
    });
  });

  it('opens on the selected option', () => {
    const state = picker({ ...base, value: new Date(2026, 11, 5, 10, 0, 30) });
    expect(run(state, click)?.highlight).toBe(keyOf('10:00'));
  });

  it('opens on the first enabled option when the value is between options', () => {
    const state = picker({ ...base, value: new Date(2026, 11, 5, 9, 45) });
    expect(run(state, click)?.highlight).toBe(keyOf('09:30'));
  });

  it.each<['selected' | 'first' | 'last', string]>([
    ['selected', '09:30'],
    ['first', '09:30'],
    ['last', '10:30'],
  ])('key open %s highlights %s, skipping disabled edges', (initial, time) => {
    expect(run(picker(base), { type: 'TRIGGER.OPEN', initial, event })?.highlight).toBe(keyOf(time));
  });

  it.each<[string, Partial<TimePickerProps>]>([
    ['disabled', { disabled: true }],
    ['read only', { readOnly: true }],
    ['an empty options list', { options: [] }],
    ['options none of which is a time', { options: [{ value: 'x', label: 'x' }] }],
  ])('never opens while %s', (_name, props) => {
    const state = picker({ ...base, ...props });
    expect(run(state, click)).toBeNull();
    expect(run(state, { type: 'TRIGGER.OPEN', initial: 'selected', event })).toBeNull();
    expect(run(state, { type: 'SEGMENT.OPEN', event })).toBeNull();
  });

  it('ignores an open key while open', () => {
    expect(run(withHighlight(), { type: 'TRIGGER.OPEN', initial: 'first', event })).toBeNull();
  });
});

describe('the segment key Alt+ArrowDown', () => {
  it('opens and moves focus to the trigger', () => {
    expect(run(picker(base), { type: 'SEGMENT.OPEN', event })).toMatchObject({
      open: { open: true, reason: 'trigger' },
      focus: 'trigger',
    });
  });

  it('only moves focus while the list is open', () => {
    expect(run(withHighlight(), { type: 'SEGMENT.OPEN', event })).toEqual({ focus: 'trigger' });
  });
});

describe('the open model set from code', () => {
  it('highlights the selected option, with no focus move', () => {
    const result = run(picker({ ...base, value: new Date(2026, 11, 5, 10, 0) }), { type: 'OPEN.SYNC', open: true });
    expect(result).toEqual({ highlight: keyOf('10:00'), reveal: true });
  });

  it.each<[string, Partial<TimePickerProps>]>([
    ['disabled', { disabled: true }],
    ['read only', { readOnly: true }],
    ['empty', { options: [] }],
  ])('is turned back to closed while %s', (_name, props) => {
    expect(run(picker({ ...base, ...props }), { type: 'OPEN.SYNC', open: true })?.open).toEqual({
      open: false,
      reason: 'trigger',
    });
  });

  it('clears the highlight when written closed', () => {
    expect(run(picker(base, { highlighted: keyOf('10:00') }), { type: 'OPEN.SYNC', open: false })).toEqual({
      highlight: null,
    });
    expect(run(picker(base), { type: 'OPEN.SYNC', open: false })).toBeNull();
  });
});

/** The value rows of the Behaviour table: nothing a close does changes the value. */
describe('closing without a choice', () => {
  const noValue = (result: ReturnType<typeof run>): void => {
    expect(result).not.toBeNull();
    expect(result).not.toHaveProperty('value');
    expect(result).not.toHaveProperty('chosen');
    expect(result?.highlight).toBeNull();
  };

  it.each<[string, TimePickerEvent, string]>([
    ['Escape', { type: 'LIST.DISMISS', reason: 'escape', event }, 'escape'],
    ['an outside press', { type: 'LIST.DISMISS', reason: 'outside-press', event }, 'outside-press'],
    ['Tab', { type: 'LIST.DISMISS', reason: 'blur', event }, 'blur'],
    ['a press on the trigger', click, 'trigger'],
    ['Enter with no highlight', choose, 'blur'],
  ])('%s keeps the value and reports %s', (_name, sent, reason) => {
    const state = opened({ ...base, value: new Date(2026, 11, 5, 14, 35, 20) });
    const result = run(state, sent);
    noValue(result);
    expect(result?.open).toEqual({ open: false, reason });
  });

  it('does nothing while closed', () => {
    expect(run(picker(base), { type: 'LIST.DISMISS', reason: 'escape', event })).toBeNull();
    expect(run(picker(base), choose)).toBeNull();
  });
});

/** The choice rows of the Behaviour table. */
describe('choosing', () => {
  const chosenState = (value: Date | null, props: Partial<TimePickerProps> = {}, key = keyOf('09:30')) =>
    opened({ locale: 'de-DE', min: '09:00', max: '10:00', value, ...props }, { highlighted: key });

  it('from null writes today at the time, zero seconds and milliseconds', () => {
    const result = run(chosenState(null), choose);
    expect(result?.value).toEqual(new Date(2026, 11, 5, 9, 30, 0, 0));
    expect(result?.chosen).toEqual(new Date(2026, 11, 5, 9, 30, 0, 0));
    expect(result?.open).toEqual({ open: false, reason: 'select' });
    expect(result?.highlight).toBeNull();
  });

  it('from a value keeps its day and its seconds', () => {
    const result = run(chosenState(new Date(2026, 11, 5, 14, 35, 20, 120)), choose);
    expect(result?.value).toEqual(new Date(2026, 11, 5, 9, 30, 20, 120));
  });

  it('keeps another day than today', () => {
    const result = run(chosenState(new Date(2027, 2, 9, 14, 35, 20)), choose);
    expect(result?.value).toEqual(new Date(2027, 2, 9, 9, 30, 20, 0));
  });

  it('the selected option leaves the value alone but still reports the choice and closes', () => {
    const value = new Date(2026, 11, 5, 9, 30, 45);
    const result = run(chosenState(value), choose);
    expect(result).not.toHaveProperty('value');
    expect(result?.chosen).toEqual(value);
    expect(result?.chosen).not.toBe(value);
    expect(result?.open).toEqual({ open: false, reason: 'select' });
  });

  it('at granularity second writes the seconds of the option', () => {
    const state = chosenState(new Date(2026, 11, 5, 14, 35, 20), { granularity: 'second' }, keyOf('09:30'));
    expect(run(state, choose)?.value).toEqual(new Date(2026, 11, 5, 9, 30, 0, 0));
  });

  it('at granularity hour writes the hour and keeps minute and second', () => {
    const state = chosenState(new Date(2026, 11, 5, 14, 35, 20), { granularity: 'hour' }, keyOf('09:00'));
    expect(run(state, choose)?.value).toEqual(new Date(2026, 11, 5, 9, 35, 20, 0));
  });

  it('at granularity hour from null writes zero minutes', () => {
    const state = chosenState(null, { granularity: 'hour' }, keyOf('09:00'));
    expect(run(state, choose)?.value).toEqual(new Date(2026, 11, 5, 9, 0, 0, 0));
  });

  it('a press on an option chooses it, Enter chooses the highlighted one', () => {
    const state = chosenState(null);
    const pressed = run(state, { type: 'OPTION.CLICK', key: keyOf('10:00'), event });
    expect(pressed?.value).toEqual(new Date(2026, 11, 5, 10, 0, 0, 0));
    expect(run(state, choose)?.value).toEqual(new Date(2026, 11, 5, 9, 30, 0, 0));
  });

  it('never chooses a disabled option, an unknown key or while closed', () => {
    const state = opened({ ...base }, { highlighted: keyOf('09:00') });
    expect(run(state, { type: 'OPTION.CLICK', key: keyOf('09:00'), event })).toBeNull();
    expect(run(state, choose)).toBeNull();
    expect(run(state, { type: 'OPTION.CLICK', key: 'nope', event })).toBeNull();
    expect(run(picker(base), { type: 'OPTION.CLICK', key: keyOf('10:00'), event })).toBeNull();
  });

  it('writes the time the granularity shows from the clock only through state.today', () => {
    expect(TODAY.getDate()).toBe(5);
    const result = run(chosenState(null, { today: new Date(2030, 0, 2, 3, 4, 5) }), choose);
    expect(result?.value).toEqual(new Date(2030, 0, 2, 9, 30, 0, 0));
  });
});

describe('moving', () => {
  it('moves the highlight and reveals it, only while open', () => {
    expect(run(withHighlight(), { type: 'LIST.MOVE', key: keyOf('10:00'), event })).toEqual({
      highlight: keyOf('10:00'),
      reveal: true,
    });
    expect(run(picker(base), { type: 'LIST.MOVE', key: keyOf('10:00'), event })).toBeNull();
  });

  it('highlights an enabled option under the pointer, not a disabled one or the same one', () => {
    const state = withHighlight();
    expect(run(state, { type: 'OPTION.POINTER_MOVE', key: keyOf('10:00'), event })).toEqual({
      highlight: keyOf('10:00'),
    });
    expect(run(state, { type: 'OPTION.POINTER_MOVE', key: keyOf('09:00'), event })).toBeNull();
    expect(run(state, { type: 'OPTION.POINTER_MOVE', key: keyOf('09:30'), event })).toBeNull();
    expect(run(picker(base), { type: 'OPTION.POINTER_MOVE', key: keyOf('10:00'), event })).toBeNull();
  });
});
