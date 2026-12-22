import { Component, ViewEncapsulation, booleanAttribute, forwardRef, input, model } from '@angular/core';
import type { DateRange } from '@cocokits/cdk/date';
import type { CalendarState } from '@cocokits/machines/calendar';
import { CCK_CALENDAR, CckCalendarBase } from './calendar-base';
import { provideCckCalendarHost } from './calendar-host';
import { CALENDAR_LAYOUT_IMPORTS } from './calendar-layout-imports';

/**
 * A calendar where the user picks a start day and an end day. It is the Calendar with a range value: a header with the
 * previous, view and next buttons, and one grid of days per visible month.
 *
 * The value is a model of type `{ start: Date; end: Date } | null`. Use `[(selected)]` to read and change it. The first pick sets the
 * start of the range and shows the range up to the day under the pointer or the focus. The second pick sets the
 * value, whichever of the two days comes first. Escape drops the first pick. The same day twice gives a range of one day.
 *
 * A range may not hold a blocked day unless `allowNonContiguousRanges` is set. The keys still move the focus onto a blocked day, so the
 * user can read it.
 *
 * @example
 * <cck-range-calendar [(selected)]="trip" [numberOfMonths]="2" aria-label="Trip dates" />
 * <!-- In the class: readonly trip = signal({ start: new Date(2026, 11, 7), end: new Date(2026, 11, 13) }); -->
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
  selector: 'cck-range-calendar',
  exportAs: 'cckRangeCalendar',
  encapsulation: ViewEncapsulation.None,
  imports: CALENDAR_LAYOUT_IMPORTS,
  host: { '[attr.allownoncontiguousranges]': 'null' },
  providers: [provideCckCalendarHost(), { provide: CCK_CALENDAR, useExisting: forwardRef(() => CckRangeCalendar) }],
  templateUrl: './calendar.html',
})
export class CckRangeCalendar extends CckCalendarBase<DateRange> {
  /**
   * The selected range, or `null`. Use `[(selected)]` to read and change it. The user's picks keep the time of the old start and end.
   * @remarks Writing the value from code never emits `selectedChange`. The change is reported once, when the second day is picked.
   * @example
   * <cck-range-calendar [(selected)]="trip" aria-label="Trip dates" />
   * <!-- In the class: readonly trip = signal<DateRange | null>(null); -->
   * @cckSemantic calendar.value
   * @cckDefaultDiffers The model has its own start, `null`; there is no separate default input.
   * @defaultValue null
   */
  readonly selected = model<DateRange | null>(null);

  /**
   * Whether a range may hold a blocked day. When not set, the days beyond the first blocked day on each side are disabled while the range is picked.
   * @example
   * <cck-range-calendar allowNonContiguousRanges [dateFilter]="weekdaysOnly" aria-label="Trip dates" />
   * @cckSemantic calendar.allowNonContiguousRanges
   * @defaultValue false
   */
  readonly allowNonContiguousRanges = input(false, { transform: booleanAttribute });

  protected readonly selection = 'range';

  protected override rootState(): Partial<CalendarState> {
    return { allowNonContiguousRanges: this.allowNonContiguousRanges() };
  }

  protected setSelected(value: DateRange | Date): void {
    this.selected.set(value as DateRange);
  }
}
