import { parseNumber } from '@cocokits/cdk/i18n';
import { segmentedFieldKeymap } from './segmented-field-keys';
import {
  getLayout,
  getLimits,
  numbersToValue,
  readDayPeriod,
  seedNumber,
  usesDayPeriod,
  valueToNumbers,
} from './segmented-field-values';
import { getFieldAccess } from './segmented-field-view';
import type {
  EditableUnit,
  FieldSegment,
  SegmentedFieldContext,
  SegmentedFieldEffects,
  SegmentedFieldEvent,
  SegmentedFieldKey,
  SegmentedFieldNumbers,
  SegmentedFieldResult,
  SegmentedFieldState,
} from './segmented-field.types';

/** The larger step of Page Up and Page Down. */
const PAGE_STEP: Readonly<Record<EditableUnit, number>> = {
  year: 5,
  month: 2,
  day: 7,
  hour: 2,
  minute: 15,
  second: 15,
  dayPeriod: 1,
};

type Fill = 'empty' | 'partial' | 'complete';

const copy = (value: Date | null): Date | null => (value === null ? null : new Date(value.getTime()));

function fillOf(numbers: SegmentedFieldNumbers, context: SegmentedFieldContext): Fill {
  const filled = context.units.filter((unit) => numbers[unit] !== undefined).length;
  if (filled === 0) return 'empty';
  return filled === context.units.length ? 'complete' : 'partial';
}

function without<T extends object>(record: T, unit: EditableUnit): T {
  return Object.fromEntries(Object.entries(record).filter(([key]) => key !== unit)) as T;
}

function fromValue(value: Date | null, context: SegmentedFieldContext, focused: EditableUnit | null) {
  const numbers = valueToNumbers(value, context);
  return {
    numbers,
    typed: {},
    focused,
    incomplete: fillOf(numbers, context) === 'partial',
    value: copy(value),
  } satisfies SegmentedFieldState;
}

/**
 * The start state of a field: every unit shows the value, or is empty for `null`.
 *
 * @param context - The field.
 * @returns The state.
 */
export function createSegmentedFieldState(context: SegmentedFieldContext): SegmentedFieldState {
  return fromValue(context.value, context, null);
}

/** Sets a number and keeps the rest consistent: the first hour sets AM, and a month or year change clips the day. */
function setNumber(
  numbers: SegmentedFieldNumbers,
  unit: EditableUnit,
  number: number,
  context: SegmentedFieldContext,
): SegmentedFieldNumbers {
  const next: Partial<Record<EditableUnit, number>> = { ...numbers, [unit]: number };
  if (unit === 'hour' && next.dayPeriod === undefined && usesDayPeriod(context)) next.dayPeriod = 0;
  if ((unit === 'month' || unit === 'year') && next.day !== undefined) {
    next.day = Math.min(next.day, getLimits('day', next, context).max);
  }
  return next;
}

/**
 * Builds the next state. A complete field builds its value and emits it when it changed (or was not complete
 * before); a field emptied to the last unit emits `null`.
 */
function commit<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  today: Date,
  patch: Pick<SegmentedFieldState, 'numbers'> & Partial<Pick<SegmentedFieldState, 'typed' | 'focused'>>,
  effects: SegmentedFieldEffects<R> = {},
): SegmentedFieldResult<R> {
  const fill = fillOf(patch.numbers, context);
  let { numbers, value } = { numbers: patch.numbers, value: state.value };
  let emit: SegmentedFieldEffects<R>['emit'];
  if (fill === 'complete') {
    const built = numbersToValue(numbers, state.value, context, today);
    if (fillOf(state.numbers, context) !== 'complete' || value?.getTime() !== built.getTime()) {
      emit = { value: copy(built), reason: 'user' };
    }
    value = built;
    numbers = valueToNumbers(built, context);
  } else if (fill === 'empty' && value !== null) {
    value = null;
    emit = { value: null, reason: 'user' };
  }
  return {
    state: {
      numbers,
      typed: patch.typed ?? state.typed,
      focused: patch.focused === undefined ? state.focused : patch.focused,
      incomplete: fill === 'partial',
      value,
    },
    effects: emit === undefined ? effects : { ...effects, emit },
  };
}

function move<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  unit: EditableUnit,
  direction: 1 | -1,
): SegmentedFieldResult<R> {
  const { order } = getLayout(context);
  const target = order[order.indexOf(unit) + direction];
  if (target === undefined) return { state, effects: { edge: direction > 0 ? 'after-last' : 'before-first' } };
  return { state: { ...state, focused: target, typed: {} }, effects: { focus: target } };
}

function stepNumber(
  unit: EditableUnit,
  current: number,
  delta: number,
  numbers: SegmentedFieldNumbers,
  context: SegmentedFieldContext,
): number {
  const { min, max } = getLimits(unit, numbers, context);
  const range = max - min + 1;
  return ((((current - min + delta) % range) + range) % range) + min;
}

function remove<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  event: { readonly unit: EditableUnit; readonly key: SegmentedFieldKey; readonly today: Date },
): SegmentedFieldResult<R> {
  const { unit } = event;
  const shown = state.numbers[unit];
  const digits = unit === 'dayPeriod' ? '' : (state.typed[unit] ?? (shown === undefined ? '' : String(shown)));
  const typed = without(state.typed, unit);
  if (unit === 'dayPeriod' && shown !== undefined) {
    return commit(state, context, event.today, { numbers: without(state.numbers, unit), typed });
  }
  if (digits === '') return event.key === 'Backspace' ? move(state, context, unit, -1) : { state, effects: {} };
  const rest = digits.slice(0, -1);
  const number = rest === '' ? undefined : Number(rest);
  if (number === undefined)
    return commit(state, context, event.today, { numbers: without(state.numbers, unit), typed });
  const valid = number >= getLimits(unit, state.numbers, context).min;
  const numbers = valid ? setNumber(state.numbers, unit, number, context) : without(state.numbers, unit);
  return commit(state, context, event.today, { numbers, typed: { ...typed, [unit]: rest } });
}

function onKey<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  event: Extract<SegmentedFieldEvent, { type: 'SEGMENT.KEY' }>,
): SegmentedFieldResult<R> {
  const { unit, key, today } = event;
  const action = segmentedFieldKeymap[key];
  if (action === 'previous' || action === 'next') return move(state, context, unit, action === 'next' ? 1 : -1);
  if (getFieldAccess(context).readOnly) return { state, effects: {} };
  if (action === 'remove') return remove(state, context, event);
  const { min, max } = getLimits(unit, state.numbers, context);
  const current = state.numbers[unit];
  let number: number;
  if (action === 'min') number = min;
  else if (action === 'max') number = max;
  else if (current === undefined) number = seedNumber(unit, today, context);
  else {
    const size = key.startsWith('Page') ? PAGE_STEP[unit] : 1;
    number = stepNumber(unit, current, action === 'increment' ? size : -size, state.numbers, context);
  }
  const typed = without(state.typed, unit);
  return commit(state, context, today, { numbers: setNumber(state.numbers, unit, number, context), typed });
}

function typeDigit<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  unit: EditableUnit,
  digit: number,
  today: Date,
): SegmentedFieldResult<R> {
  const { min, max } = getLimits(unit, state.numbers, context);
  let typed = (state.typed[unit] ?? '') + String(digit);
  let number = Number(typed);
  if (number > max) {
    typed = String(digit);
    number = digit;
  }
  const numbers = number >= min ? setNumber(state.numbers, unit, number, context) : without(state.numbers, unit);
  const advance = number * 10 > max || typed.length >= String(max).length;
  if (!advance) return commit(state, context, today, { numbers, typed: { ...state.typed, [unit]: typed } });
  const next = getLayout(context).order[getLayout(context).order.indexOf(unit) + 1];
  if (next === undefined) {
    return commit(state, context, today, { numbers, typed: { ...state.typed, [unit]: typed } }, { edge: 'after-last' });
  }
  return commit(state, context, today, { numbers, typed: {}, focused: next }, { focus: next });
}

/**
 * Whether a composed text needs no more characters, so it can be typed before the composition ends. A number may
 * always get another digit, so only the day period answers yes.
 *
 * @param segment - The segment that the text is composed in.
 * @param text - The text so far.
 * @param context - The field.
 * @returns `true` when the text already tells AM from PM.
 * @internal
 */
export function completesSegment(segment: FieldSegment, text: string, context: SegmentedFieldContext): boolean {
  return segment.type === 'dayPeriod' && readDayPeriod(text, context.locale) !== null;
}

function typeDayPeriod<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  text: string,
  today: Date,
): SegmentedFieldResult<R> {
  const dayPeriod = readDayPeriod(text, context.locale);
  if (dayPeriod === null) return { state, effects: {} };
  return commit(state, context, today, { numbers: { ...state.numbers, dayPeriod } });
}

function onType<R extends string>(
  start: SegmentedFieldState,
  context: SegmentedFieldContext,
  event: Extract<SegmentedFieldEvent, { type: 'SEGMENT.TYPE' }>,
): SegmentedFieldResult<R> {
  let state = start;
  let unit = event.unit;
  let effects: SegmentedFieldEffects<R> = {};
  const chars = Array.from(event.text);
  for (const [index, char] of chars.entries()) {
    if (unit === 'dayPeriod') {
      const last = typeDayPeriod<R>(state, context, chars.slice(index).join(''), event.today);
      return { state: last.state, effects: { ...effects, ...last.effects } };
    }
    const digit = parseNumber(char, context.locale);
    if (digit === null || !Number.isInteger(digit) || digit < 0 || digit > 9) continue;
    const step = typeDigit<R>(state, context, unit, digit, event.today);
    state = step.state;
    effects = { ...effects, ...step.effects };
    if (step.effects.focus !== undefined) unit = step.effects.focus;
  }
  return { state, effects };
}

function onBlur<R extends string>(state: SegmentedFieldState, context: SegmentedFieldContext): SegmentedFieldResult<R> {
  const restored = state.value !== null && state.incomplete ? valueToNumbers(state.value, context) : state.numbers;
  return {
    state: {
      ...state,
      numbers: restored,
      typed: {},
      focused: null,
      incomplete: fillOf(restored, context) === 'partial',
    },
    effects: {},
  };
}

function onFocus<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  unit: EditableUnit,
): SegmentedFieldResult<R> {
  if (getFieldAccess(context).disabled) return { state, effects: {} };
  return { state: { ...state, focused: unit, typed: state.focused === unit ? state.typed : {} }, effects: {} };
}

/** A value written by the block or the form: the segments show it and the effect carries it. */
function onWrite<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  value: Date | null,
  reason?: 'form-reset' | R,
): SegmentedFieldResult<R> {
  const next = fromValue(value, context, state.focused);
  return { state: next, effects: reason === undefined ? {} : { emit: { value: copy(value), reason } } };
}

/** A form reset. To the time the field already has, it shows the value again and reports nothing. */
function onReset<R extends string>(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
  value: Date | null,
): SegmentedFieldResult<R> {
  const isChange = state.value?.getTime() !== value?.getTime();
  return onWrite<R>(state, context, value, isChange ? 'form-reset' : undefined);
}

/**
 * The next state of a field and what the adapter does about it. Pure: it reads no clock (the events carry
 * `today`) and no DOM. A disabled field handles no key, no text and no focus; a read-only one moves focus only.
 *
 * @typeParam R - The reasons a block adds for its own `'VALUE.SET'` events.
 * @param state - The state now.
 * @param event - What happened.
 * @param context - The field.
 * @returns The next state and the effects: a value to emit, a segment to focus, an edge where focus stayed.
 */
export function segmentedFieldReducer<R extends string = never>(
  state: SegmentedFieldState,
  event: SegmentedFieldEvent<R>,
  context: SegmentedFieldContext,
): SegmentedFieldResult<R> {
  switch (event.type) {
    case 'VALUE.SYNC':
      return onWrite<R>(state, context, event.value);
    case 'VALUE.SET':
      return onWrite<R>(state, context, event.value, event.reason);
    case 'FORM.RESET':
      return onReset<R>(state, context, event.value);
    case 'FIELD.BLUR':
      return onBlur(state, context);
    case 'SEGMENT.FOCUS':
      return onFocus(state, context, event.unit);
    case 'SEGMENT.KEY':
      return getFieldAccess(context).disabled || !context.units.includes(event.unit)
        ? { state, effects: {} }
        : onKey(state, context, event);
    case 'SEGMENT.TYPE': {
      const { disabled, readOnly } = getFieldAccess(context);
      return disabled || readOnly || !context.units.includes(event.unit)
        ? { state, effects: {} }
        : onType(state, context, event);
    }
  }
}
