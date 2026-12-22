import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The visible text of what the calendar shows, such as "December 2026". Its id names the grid. Place it in the view
 * trigger.
 *
 * @remarks An empty tag shows the heading text; content you write inside it wins.
 * @example
 * <cck-calendar-heading />
 * @cckPart heading
 * @cckSlot default - Your own content in place of the heading text. When not set, the heading shows the text of what the calendar shows, such as "December 2026".
 */
@Component({
  selector: 'cck-calendar-heading',
  exportAs: 'cckCalendarHeading',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
  },
  template: '<ng-content>{{ calendar.parts().layout.heading }}</ng-content>',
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
