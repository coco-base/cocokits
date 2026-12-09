import {
  createSegmentedFieldState,
  getDateFieldContext,
  getFieldSegments,
  segmentedFieldReducer,
  type EditableUnit,
  type SegmentedFieldContext,
  type SegmentedFieldEffects,
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldState,
} from '../../date-field';
import { getTimeFieldContext } from '../index';

/** The clock the adapter would pass: 5 December 2026, 10:00. */
export const TODAY: Date = new Date(2026, 11, 5, 10, 0, 0);

type TimeProps = Parameters<typeof getTimeFieldContext>[0];
type DateProps = Parameters<typeof getDateFieldContext>[0];

export const timeContext = (props: Partial<TimeProps> = {}): SegmentedFieldContext =>
  getTimeFieldContext({ locale: 'en-US', value: null, generatedId: 'f', ...props });

export const dateContext = (props: Partial<DateProps> = {}): SegmentedFieldContext =>
  getDateFieldContext({ locale: 'en-US', value: null, generatedId: 'f', ...props });

type Effects = SegmentedFieldEffects<string>;

/** A reducer driven like an adapter. */
export interface Harness {
  readonly state: SegmentedFieldState;
  send: (event: SegmentedFieldEvent<string>) => Effects;
  key: (unit: EditableUnit, key: SegmentedFieldKey) => Effects;
  type: (unit: EditableUnit, text: string) => Effects;
  focus: (unit: EditableUnit) => Effects;
  blur: () => Effects;
  readonly emitted: readonly NonNullable<Effects['emit']>[];
  /** The text of each segment, `|` joined. */
  readonly text: string;
}

export function harness(context: SegmentedFieldContext): Harness {
  let state = createSegmentedFieldState(context);
  const emitted: NonNullable<Effects['emit']>[] = [];
  const send = (event: SegmentedFieldEvent<string>): Effects => {
    const result = segmentedFieldReducer<string>(state, event, context);
    state = result.state;
    if (result.effects.emit) emitted.push(result.effects.emit);
    return result.effects;
  };
  return {
    get state(): SegmentedFieldState {
      return state;
    },
    send,
    key: (unit, key) => send({ type: 'SEGMENT.KEY', unit, key, today: TODAY }),
    type: (unit, text) => send({ type: 'SEGMENT.TYPE', unit, text, today: TODAY }),
    focus: (unit) => send({ type: 'SEGMENT.FOCUS', unit }),
    blur: () => send({ type: 'FIELD.BLUR', today: TODAY }),
    emitted,
    get text(): string {
      return getFieldSegments(state, context)
        .map((segment) => segment.text)
        .join('|');
    },
  };
}

export const ymd = (date: Date | null): string | null =>
  date === null ? null : `${String(date.getFullYear())}-${String(date.getMonth() + 1)}-${String(date.getDate())}`;
export const hms = (date: Date | null): string | null =>
  date === null ? null : `${String(date.getHours())}:${String(date.getMinutes())}:${String(date.getSeconds())}`;
