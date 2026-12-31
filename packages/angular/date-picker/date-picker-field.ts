import { Component, ElementRef, ViewEncapsulation, computed, forwardRef, inject, input } from '@angular/core';
import { toCalendarDate, toLocaleCalendar } from '@cocokits/cdk/date';
import { CckAttrs, bindAttrs, themeAttrs } from '@cocokits/angular-core';
import { CCK_SEGMENTED_FIELD, CckFieldSegment, CckSegmentedFieldBase } from '@cocokits/angular/date-field';
import {
  getSegmentedFieldProps,
  type SegmentedFieldContext,
  type SegmentedFieldEdge,
  type SegmentedFieldFacts,
  type SegmentedFieldParts,
  type SegmentedFieldRootProps,
} from '@cocokits/machines/date-field';
import { datePickerAnatomy, type DatePickerFieldProps, type DatePickerPosition } from '@cocokits/machines/date-picker';
import { CCK_DATE_PICKER } from './date-picker-host';

/** The input a picker gives its field before the field is used. */
function used<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('CocoKits: a date picker field is used before its picker set its inputs.');
  return value;
}

/**
 * One date of a picker: its segments. The picker draws one (two in a range picker) and gives each its engine context,
 * its value and its props. It reports to the picker, which is the one form control.
 *
 * Not for direct use outside the picker.
 * @internal
 */
@Component({
  selector: 'span[cckDatePickerField]',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckFieldSegment],
  providers: [{ provide: CCK_SEGMENTED_FIELD, useExisting: forwardRef(() => CckDatePickerField) }],
  host: {
    '[attr.data-position]': 'fieldProps()?.["data-position"] ?? null',
    '[attr.position]': 'null',
    '[attr.enginecontext]': 'null',
    '[attr.fieldprops]': 'null',
  },
  template: `
    @for (segment of segments(); track segment.id) {
      <span [cckFieldSegment]="segment" [cckAttrs]="theme().segment">{{ segment.text }}</span>
    }
  `,
})
export class CckDatePickerField extends CckSegmentedFieldBase {
  /** Which date of the picker this field holds. */
  readonly position = input<DatePickerPosition>('start');
  /**
   * The engine context of this field, from the picker machine. The picker reads the facts of its fields before it
   * has set their inputs, so the inputs are not required; a field is used only after they are set.
   */
  readonly engineContext = input<SegmentedFieldContext | undefined>(undefined);
  /** The props of the field part, from the picker machine. */
  readonly fieldProps = input<DatePickerFieldProps | undefined>(undefined);

  private readonly picker = inject(CCK_DATE_PICKER);
  protected readonly idPrefix = datePickerAnatomy.classes.field;
  protected readonly theme = themeAttrs(datePickerAnatomy);
  protected readonly context = computed(() => used(this.engineContext()));

  /** The root props of the field part replace the ones of a Date field: only the class, the id and the range naming. */
  protected readonly parts = computed<SegmentedFieldParts>(() => {
    const parts = getSegmentedFieldProps(this.segmentState(), this.context());
    const { class: className, id, role, 'aria-label': ariaLabel } = used(this.fieldProps());
    const root = { class: className, id, role, 'aria-label': ariaLabel } as unknown as SegmentedFieldRootProps;
    // The picker names its fields and warns once itself.
    return { ...parts, root, named: true };
  });

  /** What the engine knows about this field now: the picker joins it with the other. @internal */
  readonly _facts = computed<SegmentedFieldFacts | undefined>(() =>
    this.engineContext() === undefined ? undefined : this.parts().facts,
  );

  constructor() {
    super();
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.theme().field);
  }

  /** With a month or year field the picker reports the first day of the period, so the same period is the same value. */
  protected override isSameValue(shown: Date | null, value: Date | null): boolean {
    if (shown === null || value === null) return shown === value;
    const { units, locale } = this.context();
    if (units.includes('day')) return super.isSameValue(shown, value);
    const [a, b] = [shown, value].map((date) => toLocaleCalendar(toCalendarDate(date), locale));
    return a.year === b.year && (!units.includes('month') || a.month === b.month);
  }

  /** The picker is the form control: it follows the form for its fields. */
  protected override readonly formOwner = (): null => null;

  /** The picker has its own press rule: its first segment is the first of the whole picker. */
  protected override onPress(): void {
    // Nothing to do.
  }

  protected override handleEdge(edge: SegmentedFieldEdge): void {
    this.picker._onFieldEdge(this.position(), edge);
  }

  protected override handleKey(event: KeyboardEvent): boolean {
    if (event.key !== 'ArrowDown' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
    event.preventDefault();
    this.picker._openFromField(event);
    return true;
  }
}
