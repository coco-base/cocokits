import {
  createSegmentedFieldState,
  getFieldSegments,
  getSegmentedFieldFacts,
  segmentedFieldReducer,
  type EditableUnit,
  type SegmentedFieldContext,
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldState,
} from '../../date-field';
import {
  createRangeDraft,
  getDatePickerFacts,
  getEdgeFocus,
  getFieldContext,
  getPeriodStart,
  joinRangeDraft,
  type DatePickerContext,
  type DatePickerFacts,
  type DatePickerPosition,
  type DatePickerValue,
  type EdgeFocus,
  type RangeDraft,
} from '../index';

/** The clock the adapter would pass: 5 December 2026, 10:00. */
export const TODAY: Date = new Date(2026, 11, 5, 10, 0, 0);

export const pickerContext = (props: Partial<DatePickerContext> = {}): DatePickerContext => ({
  range: false,
  locale: 'en-US',
  value: null,
  generatedId: 'p',
  ...props,
});

export const ymd = (date: Date | null): string | null =>
  date === null ? null : `${String(date.getFullYear())}-${String(date.getMonth() + 1)}-${String(date.getDate())}`;

/** What a range value looks like in the tests: `'2026-12-1 to 2026-12-9'`. */
export const rangeText = (value: DatePickerValue): string | null =>
  value === null || value instanceof Date ? ymd(value) : `${ymd(value.start) ?? ''} to ${ymd(value.end) ?? ''}`;

/**
 * Drives the picker like an adapter: one engine instance per field, the draft, the join and the edge answer. It
 * keeps the value and records what the root would report and where focus would go.
 */
export class PickerHarness {
  readonly reports: DatePickerValue[] = [];
  readonly focusMoves: (EdgeFocus | undefined)[] = [];
  value: DatePickerValue;
  draft: RangeDraft | null;
  private readonly states: Record<DatePickerPosition, SegmentedFieldState>;
  private readonly positions: readonly DatePickerPosition[];

  constructor(private readonly base: DatePickerContext) {
    this.value = base.value;
    this.draft = base.range ? createRangeDraft(base.value) : null;
    this.positions = base.range ? ['start', 'end'] : ['start'];
    this.states = {
      start: createSegmentedFieldState(this.fieldContext('start')),
      end: createSegmentedFieldState(this.fieldContext('end')),
    };
  }

  get context(): DatePickerContext {
    return { ...this.base, value: this.value, draft: this.draft ?? undefined };
  }

  fieldContext(position: DatePickerPosition): SegmentedFieldContext {
    return getFieldContext(this.context, position);
  }

  send(position: DatePickerPosition, event: SegmentedFieldEvent<string>): void {
    const result = segmentedFieldReducer<string>(this.states[position], event, this.fieldContext(position));
    this.states[position] = result.state;
    const { emit, edge } = result.effects;
    if (emit !== undefined) this.report(position, emit.value);
    if (edge !== undefined) this.focusMoves.push(getEdgeFocus(this.base.range ? position : undefined, edge));
  }

  private report(position: DatePickerPosition, date: Date | null): void {
    if (!this.base.range || this.draft === null) {
      this.value = date === null ? null : getPeriodStart(this.base, date);
      this.reports.push(this.value);
      return;
    }
    const join = joinRangeDraft(this.draft, position, date, this.value);
    this.draft = join.draft;
    if (join.emit === undefined) return;
    this.value = join.emit.value;
    this.reports.push(join.emit.value);
  }

  key(position: DatePickerPosition, unit: EditableUnit, key: SegmentedFieldKey): void {
    this.send(position, { type: 'SEGMENT.KEY', unit, key, today: TODAY });
  }

  type(position: DatePickerPosition, unit: EditableUnit, text: string): void {
    this.send(position, { type: 'SEGMENT.TYPE', unit, text, today: TODAY });
  }

  focus(position: DatePickerPosition, unit: EditableUnit): void {
    this.send(position, { type: 'SEGMENT.FOCUS', unit });
  }

  /** Every segment of a field emptied, one key at a time. */
  empty(position: DatePickerPosition): void {
    for (const unit of ['day', 'month', 'year'] as const) {
      for (let count = 0; count < 4; count += 1) this.key(position, unit, 'Backspace');
    }
  }

  /** Focus leaves the picker: each field follows its leave rule, then a value gives the draft its sides back. */
  leave(): void {
    for (const position of this.positions) this.send(position, { type: 'FIELD.BLUR', today: TODAY });
    if (this.value !== null) this.show(this.value);
  }

  /** A value written from outside, or picked in the calendar: the draft and both fields show it. */
  show(value: DatePickerValue): void {
    this.value = value;
    this.draft = this.base.range ? createRangeDraft(value) : null;
    for (const position of this.positions) {
      const side = !this.base.range ? value : (this.draft?.[position] ?? null);
      this.send(position, { type: 'VALUE.SYNC', value: side instanceof Date || side === null ? side : null });
    }
  }

  /** A form reset: the value at mount, reported with the reason. */
  reset(mount: DatePickerValue): void {
    this.show(mount);
    this.reports.push(mount);
  }

  text(position: DatePickerPosition): string {
    return getFieldSegments(this.states[position], this.fieldContext(position))
      .map((segment) => segment.text)
      .join('|');
  }

  facts(): DatePickerFacts {
    return getDatePickerFacts(
      this.positions.map((position) => getSegmentedFieldFacts(this.states[position], this.fieldContext(position))),
      this.draft,
      this.context,
    );
  }
}
