import { Component, ElementRef, ViewEncapsulation, InjectionToken, computed, inject, type Signal } from '@angular/core';
import { bindAttrs, itemThemeAttrs } from '@cocokits/angular-core';
import { calendarAnatomy, type CalendarCellState } from '@cocokits/machines/calendar';
import { injectCckCalendar } from './calendar-base';

/** The cell that a `cckCalendarCellTrigger` button belongs to. The cell gives it to its content and to the cell def template. @internal */
export interface CckCalendarCellHost {
  /** The state of the cell. */
  readonly cell: Signal<CalendarCellState>;
}

/** The nearest cell of a calendar. @internal */
export const CCK_CALENDAR_CELL = new InjectionToken<CckCalendarCellHost>('CCK_CALENDAR_CELL');

function injectCell(): Signal<CalendarCellState> {
  const host = inject(CCK_CALENDAR_CELL, { optional: true });
  if (!host) {
    throw new Error(
      'CocoKits: cckCalendarCellTrigger must be placed in a day cell, inside a <cck-calendar> or a <cck-range-calendar>.',
    );
  }
  return host.cell;
}

/**
 * The button of one day, month or year: the focus stop and the click target. The calendar draws it in every cell.
 * In a `*cckCalendarCellDef` template, write it on your own `button`.
 *
 * @remarks It takes its date and state from the cell it sits in, so it has no input. An empty button shows the day
 * text; content you write inside it wins.
 *
 * @example
 * <button cckCalendarCellTrigger *cckCalendarCellDef="let cell">{{ cell.text }}</button>
 * @cckPart cellTrigger
 * @cckSlot default - Your own content for the cell, such as the day and a mark. When not set, the button shows the day text.
 */
@Component({
  selector: 'button[cckCalendarCellTrigger]',
  exportAs: 'cckCalendarCellTrigger',
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content>{{ cell().text }}</ng-content>`,
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.aria-current]': 'props()["aria-current"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.aria-describedby]': 'props()["aria-describedby"]',
    '[attr.data-value]': 'props()["data-value"]',
    '[attr.data-selected]': 'props()["data-selected"]',
    '[attr.data-range-start]': 'props()["data-range-start"]',
    '[attr.data-range-end]': 'props()["data-range-end"]',
    '[attr.data-today]': 'props()["data-today"]',
    '[attr.data-weekend]': 'props()["data-weekend"]',
    '[attr.data-outside-month]': 'props()["data-outside-month"]',
    '[attr.data-unavailable]': 'props()["data-unavailable"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'props().onClick($event)',
    '(keydown)': 'props().onKeyDown($event)',
    '(pointerenter)': 'props().onPointerEnter()',
    '(focus)': 'props().onFocus()',
  },
})
export class CckCalendarCellTrigger {
  private readonly calendar = injectCckCalendar('cckCalendarCellTrigger');
  protected readonly cell = injectCell();
  private readonly itemAttrs = itemThemeAttrs(calendarAnatomy);

  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().cellTrigger(this.cell()));

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () =>
      this.itemAttrs('cellTrigger', { dayTone: this.cell().tone }),
    );
  }
}
