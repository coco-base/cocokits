import { Component, ViewEncapsulation, booleanAttribute, forwardRef, input, model } from '@angular/core';
import { CCK_CONTROL_GROUP } from '@cocokits/angular/form-control';
import { provideCckCalendarHost, type DateRange } from '@cocokits/angular/calendar';
import type { DatePickerContext } from '@cocokits/machines/date-picker';
import { CckDatePickerBase } from './date-picker-base';
import { CCK_DATE_PICKER } from './date-picker-host';
import { DATE_PICKER_LAYOUT_IMPORTS } from './date-picker-layout';

/**
 * A form control for a start date and an end date. The user types into two fields of year, month and day segments, or picks the first and the last day in a popup calendar. Write one tag and the picker draws the two fields, the separator, the trigger button and the popup.
 *
 * The value is `{ start, end }` of two `Date`s, or `null`. It is reported when both fields are complete, and `null` when both are empty; a half-typed range keeps the last value. A reversed range is kept, and the picker is invalid. A pick in the calendar keeps the time of the old start and end.
 *
 * The popup is modal: the page outside is inert and does not scroll, Tab stays inside, and Escape closes it (after dropping a first pick). Alt and Arrow Down on a segment opens it too. A read-only or disabled picker never opens.
 *
 * The picker works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With `startName` and `endName`, it makes two hidden native inputs that hold the dates as `YYYY-MM-DD`; each is made only while its name is set. They give `FormData`, `required`, `form`, reset and a disabling `fieldset`.
 *
 * @remarks The Calendar's `cckCalendarCellDef` and `cckCalendarHeader` templates in the picker tag reach its calendar. Add `CckCalendarImports` for them.
 * @example
 * <cck-date-range-picker [(value)]="trip" [numberOfMonths]="2" aria-label="Trip dates" />
 * <!-- In the class: readonly trip = signal({ start: new Date(2026, 11, 7), end: new Date(2026, 11, 13) }); -->
 * @cckPart root
 * @cckPart field
 * @cckPart segment
 * @cckPart separator
 * @cckPart trigger
 * @cckPart triggerIcon
 * @cckPart content
 * @cckPart calendar
 * @cckSlot default - Your own content under the calendar in the popup. It is created with the picker but shows only while the popup is open. When not set, the popup holds the calendar only.
 * @cckSlot triggerIcon ng-template[cckDatePickerTriggerIcon] - Your own markup for the icon of the trigger. When not set, the part draws the icon of the theme.
 */
@Component({
  selector: 'cck-date-range-picker',
  exportAs: 'cckDateRangePicker',
  encapsulation: ViewEncapsulation.None,
  imports: DATE_PICKER_LAYOUT_IMPORTS,
  host: {
    '[attr.startname]': 'null',
    '[attr.endname]': 'null',
    '[attr.separator]': 'null',
    '[attr.allownoncontiguousranges]': 'null',
  },
  providers: [
    provideCckCalendarHost(),
    { provide: CCK_CONTROL_GROUP, useValue: true },
    { provide: CCK_DATE_PICKER, useExisting: forwardRef(() => CckDateRangePicker) },
  ],
  templateUrl: './date-picker.html',
})
export class CckDateRangePicker extends CckDatePickerBase<DateRange> {
  /**
   * The range: `{ start, end }`, or `null` for an empty picker. Use `[(value)]` to read and change it, `[value]` to only set it, or no binding.
   * @remarks Keep the same range object while the value is the same: a new one counts as a new value. Changing the value from code never emits `valueChangeDetails`. A pick in the calendar keeps the time of the old start and end; from `null` the time is 00:00.
   * @example
   * <cck-date-range-picker [(value)]="trip" aria-label="Trip dates" />
   * <!-- In the class: readonly trip = signal<DateRange | null>(null); -->
   * @cckSemantic *.value
   * @defaultValue null
   */
  readonly value = model<DateRange | null>(null);

  /** Signal Forms sets it; a range sends `startName` and `endName`. @internal */
  override readonly name = input('');

  /**
   * The `name` of the hidden input of the start date. When not set, no hidden input is made for the start date.
   * @example
   * <cck-date-range-picker startName="from" endName="to" aria-label="Trip dates" />
   * @cckSemantic date-picker.startName
   */
  readonly startName = input<string | undefined>(undefined);

  /**
   * The `name` of the hidden input of the end date. When not set, no hidden input is made for the end date.
   * @example
   * <cck-date-range-picker startName="from" endName="to" aria-label="Trip dates" />
   * @cckSemantic date-picker.endName
   */
  readonly endName = input<string | undefined>(undefined);

  /**
   * The text between the two fields. It is hidden from assistive technology.
   * @example
   * <cck-date-range-picker separator="to" aria-label="Trip dates" />
   * @cckSemantic none
   * @cckParity It sets the text of the separator that the tag renders.
   * @defaultValue '–'
   */
  readonly separator = input('–');

  /**
   * Whether a range may hold a blocked day. When not set, a range with a blocked day is invalid. The calendar then disables the days beyond the first blocked day while the range is picked.
   * @example
   * <cck-date-range-picker allowNonContiguousRanges [isDateUnavailable]="isWeekend" aria-label="Trip dates" />
   * @cckSemantic date-picker.allowNonContiguousRanges
   * @defaultValue false
   */
  readonly allowNonContiguousRanges = input(false, { transform: booleanAttribute });

  protected readonly range = true;
  protected readonly separatorText = this.separator;

  protected override rangeContext(): Pick<DatePickerContext, 'startName' | 'endName' | 'allowNonContiguousRanges'> {
    return {
      startName: this.startName(),
      endName: this.endName(),
      allowNonContiguousRanges: this.allowNonContiguousRanges(),
    };
  }
}
