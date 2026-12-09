import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { injectCckCalendar } from './calendar-base';

/**
 * The icon of the view trigger. It is hidden from assistive technology. It draws the icon of the theme when it has no
 * content.
 *
 * @example
 * <cck-calendar-view-trigger-icon />
 * @cckSlot default - Your own icon, in place of the icon of the theme. When not set, the part draws the icon of the theme.
 * @cckPart viewTriggerIcon
 */
@Component({
  selector: 'cck-calendar-view-trigger-icon',
  exportAs: 'cckCalendarViewTriggerIcon',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.aria-hidden]': 'props()["aria-hidden"]',
  },
  template: '<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>',
})
export class CckCalendarViewTriggerIcon {
  private readonly calendar = injectCckCalendar('cck-calendar-view-trigger-icon');

  /** @internal */
  protected readonly iconName = injectPartIconName(calendarAnatomy.block, 'viewTriggerIcon');
  /** @internal */
  protected readonly props = computed(() => this.calendar.parts().viewTriggerIcon);

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.calendar._theme().viewTriggerIcon);
  }
}
