import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The visible text of what the calendar shows, such as "December 2026". Its id names the grid. Place it in the view
 * trigger.
 *
 * @example
 * <cck-calendar-heading />
 * @cckPart heading
 */
@Component({
  selector: 'cck-calendar-heading',
  exportAs: 'cckCalendarHeading',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
  },
  template: '{{ calendar.parts().layout.heading }}',
})
export class CckCalendarHeading {
  /** @internal */
  protected readonly calendar = injectCckCalendar('cck-calendar-heading');
  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().heading);

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.calendar._theme().heading);
  }
}
