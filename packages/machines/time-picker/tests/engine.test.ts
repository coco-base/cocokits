import { describe, expect, it } from 'vitest';
import {
  getFieldSegments,
  segmentedFieldReducer,
  type EditableUnit,
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldState,
} from '../../date-field';
import { getTimeFieldContext } from '../../time-field';
import type { TimePickerEvent, TimePickerProps, TimePickerState } from '../index';
import { createTimePickerState, transitionTimePicker } from '../index';
import { TODAY, event } from './fixtures';

type Reason = 'option';

/** An adapter in miniature: the engine state, the open model and the highlight, driven by events. */
function driver(props: Partial<TimePickerProps> = {}) {
  const all: TimePickerProps = { locale: 'en-US', value: null, generatedId: 'tp', today: TODAY, ...props };
  let segments: SegmentedFieldState | undefined;
  let open = false;
  let highlighted: string | undefined;
  const emitted: { value: Date | null; reason: string }[] = [];
  const state = (): TimePickerState => createTimePickerState(all, { segments, open, mounted: open, highlighted });
  const engine = (sent: SegmentedFieldEvent<Reason>): void => {
    const current = state();
    const result = segmentedFieldReducer<Reason>(current.segments, sent, current.context);
    segments = result.state;
    if (result.effects.emit) emitted.push(result.effects.emit);
  };
  const send = (sent: TimePickerEvent): ReturnType<typeof transitionTimePicker> => {
    const result = transitionTimePicker(state(), sent);
    if (result?.open) open = result.open.open;
    if (result?.highlight !== undefined) highlighted = result.highlight ?? undefined;
    if (result?.value) engine({ type: 'VALUE.SET', value: result.value, reason: 'option' });
    return result;
  };
  return {
    state,
    send,
    emitted,
    key: (unit: EditableUnit, key: SegmentedFieldKey): void => {
      engine({ type: 'SEGMENT.KEY', unit, key, today: TODAY });
    },
    type: (unit: EditableUnit, text: string): void => {
      engine({ type: 'SEGMENT.TYPE', unit, text, today: TODAY });
    },
    sync: (value: Date | null): void => {
      engine({ type: 'VALUE.SYNC', value });
    },
    get text() {
      const current = state();
      return getFieldSegments(current.segments, current.context)
        .map((segment) => segment.text)
        .join('|');
    },
  };
}

const click: TimePickerEvent = { type: 'TRIGGER.CLICK', event };
const choose: TimePickerEvent = { type: 'LIST.CHOOSE', event };
const selectedLabel = (state: TimePickerState): string | undefined =>
  state.listItems().find((item) => state.value !== null && state.isItemEqual(item.value, state.value))?.label;

describe('a choice through the engine', () => {
  it('shows the time in the segments, emits once with the reason option and keeps the day', () => {
    const run = driver({ locale: 'de-DE', value: new Date(2027, 2, 9, 14, 35, 20) });
    run.send(click);
    run.send({ type: 'LIST.MOVE', key: '09-30-00', event });
    run.send(choose);
    expect(run.text).toBe('09|:|30');
    expect(run.emitted).toEqual([{ value: new Date(2027, 2, 9, 9, 30, 20), reason: 'option' }]);
    expect(run.state().open).toBe(false);
  });

  it('from half-filled segments replaces them with the chosen time', () => {
    const run = driver({ locale: 'de-DE', value: new Date(2026, 11, 5, 14, 35) });
    run.key('minute', 'Backspace');
    run.key('minute', 'Backspace');
    expect(run.text).toBe('14|:|––');
    run.send(click);
    run.send({ type: 'OPTION.CLICK', key: '09-00-00', event });
    expect(run.text).toBe('09|:|00');
    expect(run.emitted.at(-1)).toMatchObject({ reason: 'option' });
  });

  it('from an empty field writes today', () => {
    const run = driver({ locale: 'de-DE' });
    run.send(click);
    run.send({ type: 'OPTION.CLICK', key: '09-30-00', event });
    expect(run.emitted).toEqual([{ value: new Date(2026, 11, 5, 9, 30, 0, 0), reason: 'option' }]);
  });

  it('chosen again with the same time changes nothing and emits nothing', () => {
    const run = driver({ locale: 'de-DE', value: new Date(2026, 11, 5, 9, 30, 45) });
    run.send(click);
    expect(run.state().highlighted).toBe('09-30-00');
    const result = run.send(choose);
    expect(result?.chosen).toEqual(new Date(2026, 11, 5, 9, 30, 45));
    expect(run.emitted).toEqual([]);
    expect(run.text).toBe('09|:|30');
  });
});

describe('the selected option follows the value', () => {
  it('moves while open when a time is typed, and when the value is written from outside', () => {
    const run = driver({ locale: 'de-DE', value: new Date(2026, 11, 5, 9, 30) });
    run.send(click);
    expect(selectedLabel(run.state())).toBe('09:30');
    run.type('hour', '1');
    run.type('hour', '0');
    expect(run.emitted.at(-1)).toEqual({ value: new Date(2026, 11, 5, 10, 30), reason: 'user' });
    expect(selectedLabel(run.state())).toBe('10:30');
    run.key('minute', 'ArrowDown');
    expect(selectedLabel(run.state())).toBeUndefined();
    run.sync(new Date(2026, 11, 5, 12, 0));
    expect(selectedLabel(run.state())).toBe('12:00');
  });

  it('keeps the value while a unit is emptied, so the selected option stays', () => {
    const run = driver({ locale: 'de-DE', interval: '5m', value: new Date(2026, 11, 5, 9, 5) });
    run.key('minute', 'Backspace');
    expect(run.text).toBe('09|:|––');
    expect(run.state().segments.incomplete).toBe(true);
    expect(selectedLabel(run.state())).toBe('09:05');
  });
});

describe('the segments are the Time field segments', () => {
  const script: readonly (readonly [string, EditableUnit, string])[] = [
    ['type', 'hour', '9'],
    ['type', 'minute', '45'],
    ['key', 'minute', 'ArrowUp'],
    ['key', 'hour', 'PageDown'],
    ['key', 'hour', 'End'],
    ['key', 'minute', 'Backspace'],
    ['type', 'dayPeriod', 'p'],
    ['key', 'dayPeriod', 'ArrowDown'],
    ['key', 'minute', 'Home'],
  ];

  it.each([
    { locale: 'en-US' },
    { locale: 'de-DE' },
    { locale: 'fa-IR' },
    { locale: 'en-US', granularity: 'second' as const },
    { locale: 'de-DE', hourCycle: 12 as const },
  ])('shows and emits what a Time field does for %j', (props) => {
    const run = driver(props);
    const field = getTimeFieldContext({ ...props, value: null, generatedId: 'tp' });
    let reference = segmentedFieldReducer(
      { numbers: {}, typed: {}, focused: null, incomplete: false, value: null },
      { type: 'VALUE.SYNC', value: null },
      field,
    ).state;
    const texts: string[] = [];
    const referenceTexts: string[] = [];
    const emitted: unknown[] = [];
    for (const [kind, unit, input] of script) {
      const sent: SegmentedFieldEvent =
        kind === 'type'
          ? { type: 'SEGMENT.TYPE', unit, text: input, today: TODAY }
          : { type: 'SEGMENT.KEY', unit, key: input as SegmentedFieldKey, today: TODAY };
      if (kind === 'type') run.type(unit, input);
      else run.key(unit, input as SegmentedFieldKey);
      const result = segmentedFieldReducer(reference, sent, field);
      reference = result.state;
      if (result.effects.emit) emitted.push(result.effects.emit);
      texts.push(run.text);
      referenceTexts.push(
        getFieldSegments(reference, field)
          .map((segment) => segment.text)
          .join('|'),
      );
    }
    expect(texts).toEqual(referenceTexts);
    expect(run.emitted).toEqual(emitted);
  });
});
