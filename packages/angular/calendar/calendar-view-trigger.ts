import { Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The button that holds the heading and its icon. It opens the year view from the day view, and returns to the day
 * view from the other views.
 *
 * @remarks Its name is the heading with "choose month and year" or "choose date", so the visible text is in the name.
 * With `minView` `year` on the calendar the button does nothing and is `aria-disabled`.
 * @example
 * <button cckCalendarViewTrigger>
 *   <cck-calendar-heading />
 *   <cck-calendar-view-trigger-icon />
 * </button>
 * @cckSlot default - The heading and its icon, or your own content. When not set, the button is empty.
 * @cckPart viewTrigger
 */
@Directive({
  selector: 'button[cckCalendarViewTrigger]',
  exportAs: 'cckCalendarViewTrigger',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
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
