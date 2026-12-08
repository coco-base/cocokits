import { defineAnatomy } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import {
  createSegmentedFieldState,
  getFieldSegments,
  getSegmentProps,
  getSegmentedFieldProps,
  segmentedFieldReducer,
  type SegmentedFieldContext,
  type SegmentedFieldEvent,
} from '../index';

const probeAnatomy = defineAnatomy({
  block: 'probe',
  parts: {
    root: { name: 'Root', description: 'The probe.' },
    segment: { name: 'Segment', description: 'A unit.' },
  },
});

const context: SegmentedFieldContext = {
  anatomy: probeAnatomy,
  units: ['day', 'month'],
  locale: 'en-US',
  value: null,
  generatedId: 'p',
};
const TODAY = new Date(2026, 11, 5);

describe('a second block drives the engine (criterion 21)', () => {
  it('imports only the public entry, types a value and reads the segments, the class and the effect', () => {
    let state = createSegmentedFieldState(context);
    const effects = [];
    for (const [unit, text] of [
      ['month', '12'],
      ['day', '25'],
    ] as const) {
      const result = segmentedFieldReducer(state, { type: 'SEGMENT.TYPE', unit, text, today: TODAY }, context);
      state = result.state;
      effects.push(result.effects);
    }
    const segments = getFieldSegments(state, context);
    expect(segments.map((segment) => segment.text)).toEqual(['12', '/', '25']);
    expect(segments.map((segment) => getSegmentProps(segment, state, context).class)).toEqual(
      Array(3).fill('cck-probe__segment'),
    );
    expect(getSegmentedFieldProps(state, context).root.class).toBe('cck-probe');
    const emitted = effects.flatMap((effect) => (effect.emit ? [effect.emit] : []));
    expect(emitted).toHaveLength(1);
    expect(emitted[0]?.value?.getMonth()).toBe(11);
    expect(emitted[0]?.value?.getDate()).toBe(25);
  });

  it('reads the ids of a 12-hour en-US time: every one different, the literals counted', () => {
    const time: SegmentedFieldContext = { ...context, units: ['hour', 'minute', 'dayPeriod'], hourCycle: 12 };
    const ids = getFieldSegments(createSegmentedFieldState(time), time).map((segment) => segment.id);
    expect(ids).toEqual(['p-hour', 'p-literal-1', 'p-minute', 'p-literal-2', 'p-dayPeriod']);
  });
});

describe("the reason of a block ('VALUE.SET', criterion 25)", () => {
  type Reason = 'option';
  const dayContext = (value: Date | null): SegmentedFieldContext => ({ ...context, value });
  const set = (value: Date | null, from: Date | null) => {
    const ctx = dayContext(from);
    return segmentedFieldReducer<Reason>(
      createSegmentedFieldState(ctx),
      { type: 'VALUE.SET', value, reason: 'option' },
      ctx,
    );
  };

  it.each([
    ['an empty field', null],
    ['a complete field', new Date(2026, 0, 2)],
  ])('shows the value on %s, is complete and emits once with the reason', (_name, from) => {
    const target = new Date(2026, 5, 7);
    const { state, effects } = set(target, from);
    expect(getFieldSegments(state, dayContext(target)).map((segment) => segment.text)).toEqual(['6', '/', '7']);
    expect(state.incomplete).toBe(false);
    expect(effects.emit).toEqual({ value: target, reason: 'option' });
    expect(effects.emit?.value).not.toBe(target);
  });

  it('shows the value on a half-filled field', () => {
    const ctx = dayContext(null);
    let state = createSegmentedFieldState(ctx);
    state = segmentedFieldReducer(state, { type: 'SEGMENT.TYPE', unit: 'month', text: '3', today: TODAY }, ctx).state;
    expect(state.incomplete).toBe(true);
    const result = segmentedFieldReducer<Reason>(
      state,
      { type: 'VALUE.SET', value: new Date(2026, 5, 7), reason: 'option' },
      ctx,
    );
    expect(result.state.incomplete).toBe(false);
    expect(result.effects.emit?.reason).toBe('option');
  });

  it('empties every segment for null', () => {
    const { state, effects } = set(null, new Date(2026, 0, 2));
    expect(state.numbers).toEqual({});
    expect(effects.emit).toEqual({ value: null, reason: 'option' });
  });

  it('does not allow the reason in the events of a block without one (type test)', () => {
    // @ts-expect-error a block that adds no reason has no 'option'
    const event: SegmentedFieldEvent = { type: 'VALUE.SET', value: null, reason: 'option' };
    const allowed: SegmentedFieldEvent<'option'> = { type: 'VALUE.SET', value: null, reason: 'option' };
    expect([event.type, allowed.type]).toEqual(['VALUE.SET', 'VALUE.SET']);
  });
});
