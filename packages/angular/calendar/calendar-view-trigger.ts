import { Directive, ElementRef, HostAttributeToken, computed, inject } from '@angular/core';
import { afterReplay, bindAttrs, listenLast } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The button that holds the heading and its icon. It opens the year view from the day view, and returns to the day
 * view from the other views.
 *
 * @remarks Its name is the heading with "choose month and year" or "choose date", so the visible text is in the name.
 * A static `aria-label` replaces it.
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
    '[attr.aria-label]': 'ownLabel ?? props()["aria-label"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'replayed($event)',
  },
})
export class CckCalendarViewTrigger {
  private readonly calendar = injectCckCalendar('cckCalendarViewTrigger');

  /** The `aria-label` written on the button. It wins over the `labels` of the calendar. @internal */
  protected readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });

  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().viewTrigger);

  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.calendar._theme().viewTrigger);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the change of view.
    listenLast(element, 'click', this.activate);
  }

  private readonly activate = (event: Event): void => {
    this.props().onClick(event);
  };

  /** A click made before hydration reaches only a `host` listener; `listenLast` does not see it. */
  protected replayed(event: Event): void {
    afterReplay(event, this.activate);
  }
}
