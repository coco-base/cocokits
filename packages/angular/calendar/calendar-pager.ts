import { Component, Directive, ElementRef, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { afterReplay, bindAttrs, injectPartIconName, listenLast } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { injectCckCalendar } from './calendar-base';

/**
 * What the previous and the next button share. Not for direct use: it is exported only so that both buttons are one
 * entry point.
 * @internal
 */
@Directive({
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.aria-label]': 'ariaLabel() || props()["aria-label"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(click)': 'replayed($event)',
  },
})
export abstract class CckCalendarPager {
  protected readonly calendar = injectCckCalendar('the calendar buttons');

  /**
   * The accessible name of the button, as `aria-label`. When not set, the `labels` of the calendar name it.
   * Bind it as `[aria-label]`, not `[attr.aria-label]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /** The part this button is. @internal */
  protected abstract readonly part: 'prevTrigger' | 'nextTrigger';

  /** The props of the button. @internal */
  protected readonly props = computed(() => this.calendar.parts()[this.part]);

  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.calendar._theme()[this.part]);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the paging.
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

/**
 * The button that shows the previous month, year or page of years. It draws the icon of the theme when it has no
 * content.
 *
 * @remarks Its name depends on the view, unless you set `aria-label`. At the first allowed page it keeps its focus and does nothing.
 *
 * @example
 * <button cckCalendarPrevTrigger></button>
 * @cckSlot default - Your own icon or text, in place of the icon of the theme. When not set, the button draws the icon of the theme.
 * @cckPart prevTrigger
 */
@Component({
  selector: 'button[cckCalendarPrevTrigger]',
  exportAs: 'cckCalendarPrevTrigger',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  template: '<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>',
})
export class CckCalendarPrevTrigger extends CckCalendarPager {
  protected readonly iconName = injectPartIconName(calendarAnatomy.block, 'prevTrigger');
  protected readonly part = 'prevTrigger';
}

/**
 * The button that shows the next month, year or page of years. It draws the icon of the theme when it has no
 * content.
 *
 * @remarks Its name depends on the view, unless you set `aria-label`. At the last allowed page it keeps its focus and does nothing.
 *
 * @example
 * <button cckCalendarNextTrigger></button>
 * @cckSlot default - Your own icon or text, in place of the icon of the theme. When not set, the button draws the icon of the theme.
 * @cckPart nextTrigger
 */
@Component({
  selector: 'button[cckCalendarNextTrigger]',
  exportAs: 'cckCalendarNextTrigger',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  template: '<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>',
})
export class CckCalendarNextTrigger extends CckCalendarPager {
  protected readonly iconName = injectPartIconName(calendarAnatomy.block, 'nextTrigger');
  protected readonly part = 'nextTrigger';
}
