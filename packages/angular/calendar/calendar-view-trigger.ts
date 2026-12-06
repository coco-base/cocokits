import { Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The button that holds the heading and its icon. In the day view it opens the year view. In the month and year
 * views it returns to the day view. Its name is the heading with "choose month and year", or "choose date".
 *
 * @example
 * <button cckCalendarViewTrigger>
 *   <cck-calendar-heading />
 *   <cck-calendar-view-trigger-icon />
 * </button>
 * @cckPart viewTrigger
 */
@Directive({
  selector: 'button[cckCalendarViewTrigger]',
  exportAs: 'cckCalendarViewTrigger',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'props().onClick($event)',
  },
})
export class CckCalendarViewTrigger {
  private readonly calendar = injectCckCalendar('cckCalendarViewTrigger');

  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().viewTrigger);

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.calendar._theme().viewTrigger);
  }
}
