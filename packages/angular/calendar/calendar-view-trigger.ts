import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import { afterReplay, bindAttrs, listenLast } from '@cocokits/angular-core';
import { injectCckCalendar } from './calendar-base';

/**
 * The button that holds the heading and its icon. It opens the year view from the day view, and returns to the day
 * view from the other views.
 *
 * @remarks Its name is the heading with "choose month and year" or "choose date", so the visible text is in the name.
 * Your own `aria-label` replaces it.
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
    '[attr.aria-label]': 'ariaLabel() ?? props()["aria-label"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'replayed($event)',
  },
})
export class CckCalendarViewTrigger {
  private readonly calendar = injectCckCalendar('cckCalendarViewTrigger');

  /**
   * The accessible name of the button, as `aria-label`. When not set, the `labels` of the calendar name it.
   * Bind it as `[aria-label]`, not `[attr.aria-label]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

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
