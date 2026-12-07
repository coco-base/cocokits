import { getDateFieldContext } from '../date-field';
import { getTimeFieldContext } from '../../time-field';
import { createSegmentedFieldState, segmentedFieldReducer } from '../segmented-field';
import { getFieldSegments } from '../segmented-field-view';
import type {
  EditableUnit,
  FieldSegment,
  SegmentedFieldContext,
  SegmentedFieldEffects,
  SegmentedFieldEvent,
  SegmentedFieldKey,
  SegmentedFieldState,
} from '../segmented-field.types';

/** The clock the adapter would pass: 5 December 2026, 10:00. */
export const TODAY: Date = new Date(2026, 11, 5, 10, 0, 0);

type DateProps = Parameters<typeof getDateFieldContext>[0];
type TimeProps = Parameters<typeof getTimeFieldContext>[0];

export const dateContext = (props: Partial<DateProps> = {}): SegmentedFieldContext =>
  getDateFieldContext({ locale: 'en-US', value: null, generatedId: 'f', ...props });

export const timeContext = (props: Partial<TimeProps> = {}): SegmentedFieldContext =>
  getTimeFieldContext({ locale: 'en-US', value: null, generatedId: 'f', ...props });

type Effects = SegmentedFieldEffects<string>;

/** A reducer driven like an adapter. */
export interface Harness {
  readonly context: SegmentedFieldContext;
  readonly state: SegmentedFieldState;
  readonly effects: Effects[];
  send: (event: SegmentedFieldEvent<string>) => Effects;
  key: (unit: EditableUnit, key: SegmentedFieldKey) => Effects;
  type: (unit: EditableUnit, text: string) => Effects;
  focus: (unit: EditableUnit) => Effects;
  blur: () => Effects;
  /** The emitted values, in order. */
  readonly emitted: readonly NonNullable<Effects['emit']>[];
  /** The text of each segment, `|` joined. */
  readonly text: string;
  readonly segments: readonly FieldSegment[];
}

/** Drives the reducer like an adapter: keeps the state and records what it was told to do. */
export function harness(context: SegmentedFieldContext): Harness {
  let state: SegmentedFieldState = createSegmentedFieldState(context);
  const effects: Effects[] = [];
  const send = (event: SegmentedFieldEvent<string>): Effects => {
    const result = segmentedFieldReducer<string>(state, event, context);
    state = result.state;
    effects.push(result.effects);
    return result.effects;
  };
  return {
    context,
    get state(): SegmentedFieldState {
      return state;
    },
    effects,
    send,
    key: (unit: EditableUnit, key: SegmentedFieldKey): Effects =>
      send({ type: 'SEGMENT.KEY', unit, key, today: TODAY }),
    type: (unit: EditableUnit, text: string): Effects => send({ type: 'SEGMENT.TYPE', unit, text, today: TODAY }),
    focus: (unit: EditableUnit): Effects => send({ type: 'SEGMENT.FOCUS', unit }),
    blur: (): Effects => send({ type: 'FIELD.BLUR', today: TODAY }),
    get emitted(): readonly NonNullable<Effects['emit']>[] {
      return effects.flatMap((effect) => (effect.emit ? [effect.emit] : []));
    },
    get text(): string {
      return getFieldSegments(state, context)
        .map((segment) => segment.text)
        .join('|');
    },
    get segments(): readonly FieldSegment[] {
      return getFieldSegments(state, context);
    },
  };
}

export const ymd = (date: Date | null): string | null =>
  date === null ? null : `${String(date.getFullYear())}-${String(date.getMonth() + 1)}-${String(date.getDate())}`;
export const hms = (date: Date | null): string | null =>
  date === null ? null : `${String(date.getHours())}:${String(date.getMinutes())}:${String(date.getSeconds())}`;

/** The last emitted value, which must be a `Date`. */
export function lastValue(h: Harness): Date {
  const value = h.emitted.at(-1)?.value;
  if (!value) throw new Error('nothing was emitted');
  return value;
}
