import { Component, ViewEncapsulation, forwardRef, input, model, signal, type InputSignal } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { CCK_CONTROL_GROUP } from '@cocokits/angular/form-control';
import { provideCckCalendarHost, type CckCalendarView } from '@cocokits/angular/calendar';
import { CckDatePickerBase } from './date-picker-base';
import { CCK_DATE_PICKER } from './date-picker-host';
import { DATE_PICKER_LAYOUT_IMPORTS } from './date-picker-layout';

/**
 * A form control for one date. The user types into year, month and day segments, or opens a calendar in a popup with the button and picks a day. Write one tag and the picker draws the segments, the trigger button and the popup.
 *
 * The value is a native `Date`, or `null` while nothing is typed. Use `[(value)]` to read and change it. A pick in the calendar changes the day and keeps the time of the old value. A half-typed date holds the last value, or `null` when it had none. A date before `min`, after `max` or blocked by `isDateUnavailable` is kept, and the picker is invalid.
 *
 * The popup is modal: the page outside is inert and does not scroll, Tab stays inside, and Escape or a press outside closes it. Alt and Arrow Down on a segment opens it too. A read-only or disabled picker never opens.
 *
 * The picker works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input that holds the date as `YYYY-MM-DD`. That input gives `FormData`, `required`, `form`, reset and a disabling `fieldset`. Inside a `cck-form-field`, the label names the picker and the popup lines up with its box.
 *
 * @remarks The segment texts come from the Date field config (`dateField`). The calendar texts, the week start and the `dayConfig` come from the Calendar config (`calendar`). The Calendar's `cckCalendarCellDef` and `cckCalendarHeader` templates in the picker tag reach its calendar. Add `CckCalendarImports` for them.
 * @example
 * <cck-date-picker [(value)]="birthday" aria-label="Date of birth" />
 * <!-- In the class: readonly birthday = signal(new Date(2026, 11, 5)); -->
 * @example
 * <cck-date-picker aria-label="Visit" [closeOnSelect]="false" #picker>
 *   <button type="button" (click)="picker.close()">Done</button>
 * </cck-date-picker>
 * @cckPart root
 * @cckPart field
 * @cckPart segment
 * @cckPart trigger
 * @cckPart triggerIcon
 * @cckPart content
 * @cckPart calendar
 * @cckSlot default - Your own content under the calendar in the popup. It is created with the picker but shows only while the popup is open. When not set, the popup holds the calendar only.
 * @cckSlot triggerIcon ng-template[cckDatePickerTriggerIcon] - Your own markup for the icon of the trigger. When not set, the part draws the icon of the theme.
 */
@Component({
  selector: 'cck-date-picker',
  exportAs: 'cckDatePicker',
  encapsulation: ViewEncapsulation.None,
  imports: DATE_PICKER_LAYOUT_IMPORTS,
  host: { '[attr.minview]': 'null' },
  providers: [
    provideCckCalendarHost(),
    { provide: CCK_CONTROL_GROUP, useValue: true },
    { provide: CCK_DATE_PICKER, useExisting: forwardRef(() => CckDatePicker) },
  ],
  templateUrl: './date-picker.html',
})
export class CckDatePicker extends CckDatePickerBase<Date> implements FormValueControl<Date | null> {
  /**
   * The date: a `Date`, or `null` for an empty picker. Use `[(value)]` to read and change it, `[value]` to only set it, or no binding.
   * @remarks Keep the same `Date` object while the value is the same: a new one counts as a new value. Changing the value from code never emits `valueChangeDetails`. A pick in the calendar keeps the time of the old value; from `null` the time is 00:00.
   * @example
   * <cck-date-picker [(value)]="birthday" aria-label="Date of birth" />
   * <!-- In the class: readonly birthday = signal<Date | null>(null); -->
   * @cckSemantic *.value
   * @defaultValue null
   */
  readonly value = model<Date | null>(null);

  /**
   * The finest view of the calendar. The segments are the units of that view and coarser: `'month'` shows year and month, `'year'` shows the year only. When not set, the picker picks days.
   * @remarks It goes to the calendar, where a pick in this view sets the value and closes the popup. A typed month or year gives the same `Date` as a pick of it. That is its first day with the time of the old value. When that day is before `min`, it becomes `min`. `isDateUnavailable` and `dayConfig` judge days only, so they are not read with `'month'` or `'year'`. A value from code is shown by its month or year and is not changed.
   * @example
   * <cck-date-picker minView="month" aria-label="Card expiry" />
   * @cckSemantic date-picker.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   * @defaultValue 'day'
   */
  readonly minView: InputSignal<CckCalendarView> = input<CckCalendarView>('day');

  protected override minViewValue(): CckCalendarView {
    return this.minView();
  }

  protected readonly range = false;
  protected readonly separatorText = signal('');
}
