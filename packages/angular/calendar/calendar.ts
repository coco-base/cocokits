import { Component, ViewEncapsulation, forwardRef, input, model, output } from '@angular/core';
import type { CalendarView } from '@cocokits/machines/calendar';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { CCK_CALENDAR, CckCalendarBase } from './calendar-base';
import { provideCckCalendarHost } from './calendar-host';
import { CALENDAR_LAYOUT_IMPORTS } from './calendar-layout-imports';
import type { CalendarChangeReason } from './calendar-types';

/**
 * A calendar where the user picks one day. Write one tag and the calendar draws a header with the previous, view and
 * next buttons, and a grid of days.
 *
 * The view trigger opens a page of years, then the months of the year you pick.
 *
 * The value is a model of type `Date | null`. Use `[(value)]` to read and change it. The calendar keeps the time of the old value when
 * the user picks a day. To pick a start and an end day, use `cck-range-calendar`.
 *
 * Name the calendar with `aria-label` or `aria-labelledby` when the page has more than one. The keyboard moves the
 * focus by day, week, month and year. The heading is repeated in a hidden live text, so a screen reader announces
 * the new month.
 *
 * @remarks The week start, the weekend days, the names and the digits come from the `locale`. With `locale="fa-IR"` the calendar shows
 * the Persian calendar, while the value stays a `Date`. A calendar that is rendered ahead of time must set `defaultFocusedValue` or a
 * value, so the server and the browser show the same month.
 * @example
 * <cck-calendar [(value)]="date" min="2026-12-01" aria-label="Appointment date" />
 * <!-- In the class: readonly date = signal(new Date(2026, 11, 5)); -->
 * @example
 * <cck-calendar aria-label="Delivery day">
 *   <button cckCalendarCellTrigger *cckCalendarCellDef="let cell">{{ cell.text }}</button>
 * </cck-calendar>
 * @example
 * <cck-calendar aria-label="Appointment date">
 *   <ng-template cckCalendarHeader>
 *     <button cckCalendarPrevTrigger></button>
 *     <button cckCalendarViewTrigger>
 *       <cck-calendar-heading />
 *       <cck-calendar-view-trigger-icon />
 *     </button>
 *     <button cckCalendarNextTrigger></button>
 *   </ng-template>
 * </cck-calendar>
 * @cckPart root
 * @cckPart header
 * @cckPart grid
 * @cckPart gridHead
 * @cckPart gridBody
 * @cckPart headCell
 * @cckPart cell
 * @cckSlot cell ng-template[cckCalendarCellDef] - Your own markup for each day cell of the day view. When not set, each cell shows a button with the day number.
 * @cckSlot header ng-template[cckCalendarHeader] - Your own markup for the header. When not set, the header shows the previous, view and next buttons.
 */
@Component({
  selector: 'cck-calendar',
  exportAs: 'cckCalendar',
  encapsulation: ViewEncapsulation.None,
  imports: CALENDAR_LAYOUT_IMPORTS,
  providers: [provideCckCalendarHost(), { provide: CCK_CALENDAR, useExisting: forwardRef(() => CckCalendar) }],
  templateUrl: './calendar.html',
  host: { '[attr.minview]': 'null' },
})
export class CckCalendar extends CckCalendarBase<Date> {
  /**
   * The selected day, or `null`. Use `[(value)]` to read and change it, `[value]` to only set it, or no binding. The user's pick keeps the time of the old value.
   * @remarks Keep the same `Date` object while the value is the same: a new one counts as a new value. Writing the value from code never emits `valueChange`. Selecting the selected day again changes nothing.
   * @example
   * <cck-calendar [(value)]="date" aria-label="Appointment date" />
   * <!-- In the class: readonly date = signal<Date | null>(new Date(2026, 11, 5)); -->
   * @cckSemantic calendar.value
   * @cckDefaultDiffers The model has its own start, `null`; there is no separate default input.
   * @defaultValue null
   */
  readonly value = model<Date | null>(null);

  /**
   * Emits after the user picks a day, or a month or a year with `minView`. It sends the new `value` (a new `Date`), the `reason` and the `event` of the pick.
   * @remarks It comes after `valueChange`. It never emits when you change the value, and never for a move of the focus, a page or a change of the view.
   * @example
   * <cck-calendar aria-label="Appointment date" (valueChangeDetails)="onChange($event.value, $event.event)" />
   * <!-- In the class: onChange(value: Date, event: Event | null) { console.log(value, event); } -->
   * @cckSemantic calendar.valueChange
   */
  readonly valueChangeDetails = output<ReasonValueChangeEvent<Date, CalendarChangeReason>>();

  /**
   * The smallest view, and the view where a pick sets the value: `day` (default), `month` or `year`. With `month` or `year` the user picks a whole month or year and the value is the first day of it.
   * @remarks The view shown is never smaller than `minView`, so `view` set to a smaller view is shown as `minView` and is not changed. With `year` the view trigger does nothing. The pick keeps the time of the old value.
   * @example
   * <cck-calendar [(value)]="month" minView="month" aria-label="Report month" />
   * <!-- In the class: readonly month = signal<Date | null>(null); -->
   * @cckSemantic calendar.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   * @defaultValue 'day'
   */
  readonly minView = input<CalendarView>('day');

  protected readonly selection = 'single';

  protected override minViewValue(): CalendarView {
    return this.minView();
  }

  protected setValue(value: Date, event: Event | null): void {
    this.value.set(value);
    this.valueChangeDetails.emit({ value: new Date(value), reason: 'select', event });
  }
}
