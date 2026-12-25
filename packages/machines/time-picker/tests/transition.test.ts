import { describe, expect, it } from 'vitest';
import type { TimePickerEvent, TimePickerProps, TimePickerState } from '../index';
import { TODAY, event, opened, outcomeOf, partsOf, picker, run } from './fixtures';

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

  it.each<{ initial: 'selected' | 'first' | 'last'; time: string }>([
    { initial: 'selected', time: '09:30' },
    { initial: 'first', time: '09:30' },
    { initial: 'last', time: '10:30' },
  ])('key open $initial highlights $time, skipping disabled edges', ({ initial, time }) => {
    expect(run(picker(base), { type: 'TRIGGER.OPEN', initial, event })?.highlight).toBe(keyOf(time));
  });

  it.each<{ by: string; props: Partial<TimePickerProps> }>([
    { by: 'disabled', props: { disabled: true } },
    { by: 'read only', props: { readOnly: true } },
    { by: 'disabled by its Form field', props: { field: { state: { disabled: true } } } },
    { by: 'read only by its Form field', props: { field: { state: { readOnly: true } } } },
    { by: 'an empty options list', props: { options: [] } },
    { by: 'options none of which is a time', props: { options: [{ value: 'x', label: 'x' }] } },
  ])('never opens while $by', ({ props }) => {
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

  it.each<{ by: string; props: Partial<TimePickerProps> }>([
    { by: 'disabled', props: { disabled: true } },
    { by: 'read only', props: { readOnly: true } },
    { by: 'disabled by its Form field', props: { field: { state: { disabled: true } } } },
    { by: 'read only by its Form field', props: { field: { state: { readOnly: true } } } },
    { by: 'empty', props: { options: [] } },
  ])('is turned back to closed while $by', ({ props }) => {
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

  it.each<{ name: string; sent: TimePickerEvent; reason: string }>([
    { name: 'Escape', sent: { type: 'LIST.DISMISS', reason: 'escape', event }, reason: 'escape' },
    {
      name: 'an outside press',
      sent: { type: 'LIST.DISMISS', reason: 'outside-press', event },
      reason: 'outside-press',
    },
    { name: 'Tab', sent: { type: 'LIST.DISMISS', reason: 'blur', event }, reason: 'blur' },
    { name: 'a press on the trigger', sent: click, reason: 'trigger' },
    { name: 'Enter with no highlight', sent: choose, reason: 'blur' },
  ])('$name keeps the value and reports $reason', ({ sent, reason }) => {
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

/** F1: the value changed while the list may be open (typed, stepped or written from outside). */
describe('the value changes', () => {
  const sync: TimePickerEvent = { type: 'VALUE.SYNC' };
  const openWith = (value: Date | null): TimePickerState => opened({ ...base, value }, { highlighted: keyOf('09:30') });

  it.each<{ name: string; value: Date | null; time: string }>([
    { name: 'a match', value: new Date(2026, 11, 5, 10, 30, 15), time: '10:30' },
    { name: 'no match', value: new Date(2026, 11, 5, 10, 45), time: '09:30' },
    { name: 'a disabled match', value: new Date(2026, 11, 5, 11, 0), time: '09:30' },
    { name: 'null', value: null, time: '09:30' },
  ])('while open, $name highlights $time and reveals it', ({ value, time }) => {
    expect(run(openWith(value), sync)).toEqual({ highlight: keyOf(time), reveal: true });
  });

  it('does nothing while closed', () => {
    expect(run(picker({ ...base, value: new Date(2026, 11, 5, 10, 0) }), sync)).toBeNull();
    expect(run(picker(base, { mounted: true }), sync)).toBeNull();
  });
});

/** The close table of the spec: what closes, and what leaves the list open. */
describe('the close table: open, highlighted and defaultPrevented', () => {
  const first = keyOf('09:30');
  const last = keyOf('10:30');
  const at = (highlighted: string): TimePickerState => opened(base, { highlighted });
  const closed = { open: false, highlighted: undefined, defaultPrevented: false };

  it.each<{ row: string; sent: TimePickerEvent }>([
    { row: 'a press on an enabled option', sent: { type: 'OPTION.CLICK', key: keyOf('10:00'), event } },
    { row: 'Escape, wherever focus is', sent: { type: 'LIST.DISMISS', reason: 'escape', event } },
    { row: 'a press on the trigger', sent: click },
    { row: 'the open model set to closed', sent: { type: 'OPEN.SYNC', open: false } },
    { row: 'a press outside', sent: { type: 'LIST.DISMISS', reason: 'outside-press', event } },
    { row: 'focus leaving the picker', sent: { type: 'LIST.DISMISS', reason: 'blur', event: null } },
  ])('$row closes, from the first and from the last option', ({ sent }) => {
    for (const from of [first, last]) {
      const state = at(from);
      // The open model written closed is the adapter's own change: the machine only clears the highlight.
      const expected = sent.type === 'OPEN.SYNC' ? { ...closed, open: state.open } : closed;
      expect(outcomeOf(state, [sent], false)).toEqual(expected);
    }
  });

  it('a press on a disabled option changes nothing', () => {
    const sent: TimePickerEvent = { type: 'OPTION.CLICK', key: keyOf('09:00'), event };
    expect(outcomeOf(at(first), [sent], false)).toEqual({ open: true, highlighted: first, defaultPrevented: false });
  });

  it('a press on a segment sends the picker nothing, so the list stays open', () => {
    const { parts, sent } = partsOf(at(last));
    for (const segment of parts.segments) {
      for (const value of Object.values(parts.segment(segment))) expect(typeof value).not.toBe('function');
    }
    expect(sent).toEqual([]);
  });

  it.each<{ by: string; extra: Partial<TimePickerProps> }>([
    { by: 'disabled', extra: { disabled: true } },
    { by: 'read only', extra: { readOnly: true } },
  ])('an open picker that becomes $by does not stay open', ({ extra }) => {
    const state = opened({ ...base, ...extra }, { highlighted: first });
    expect(outcomeOf(state, [{ type: 'OPEN.SYNC', open: true }], false)).toEqual(closed);
  });
});

/** The choice table of the spec, by each way of choosing. */
describe('the choice table', () => {
  const at = (h: number, m: number, s = 0): Date => new Date(2026, 11, 5, h, m, s);
  const list: Partial<TimePickerProps> = { locale: 'de-DE', min: '09:00', max: '10:00' };
  const ways: readonly TimePickerEvent[] = [choose, { type: 'OPTION.CLICK', key: keyOf('09:30'), event }];

  it.each<{
    row: string;
    value: Date | null;
    half?: boolean;
    granularity?: 'second';
    after: Date;
    changed: boolean;
  }>([
    { row: 'null, empty segments', value: null, after: at(9, 30), changed: true },
    { row: 'null, half-filled', value: null, half: true, after: at(9, 30), changed: true },
    { row: 'a value, complete', value: at(14, 35, 20), after: at(9, 30, 20), changed: true },
    { row: 'a value, half-filled', value: at(14, 35, 20), half: true, after: at(9, 30, 20), changed: true },
    { row: 'the selected option', value: at(9, 30, 45), after: at(9, 30, 45), changed: false },
    { row: 'granularity second', value: at(14, 35, 20), granularity: 'second', after: at(9, 30), changed: true },
  ])('$row', ({ value, half, granularity, after, changed }) => {
    const props = { ...list, value, ...(granularity ? { granularity } : {}) };
    const base = picker(props);
    const segments = half ? { ...base.segments, numbers: { hour: 7 }, incomplete: true } : base.segments;
    for (const way of ways) {
      const result = run(opened(props, { segments, highlighted: keyOf('09:30') }), way);
      expect(result?.chosen).toEqual(after);
      expect(result?.value).toEqual(changed ? after : undefined);
      expect(result?.open).toEqual({ open: false, reason: 'select' });
      expect(result?.highlight).toBeNull();
    }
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
