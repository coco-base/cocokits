import { Component, ElementRef, ViewEncapsulation, inject } from '@angular/core';
import { bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { collapsibleAnatomy } from '@cocokits/machines/collapsible';
import { injectCckCollapsible } from './collapsible';

/**
 * The open and close mark, written inside the trigger. It is decorative, so it has `aria-hidden`. Leave it empty to draw the icon the theme names for it, or put your own icon in it.
 *
 * @remarks It has `data-state`, and the theme turns it while the content is open.
 *
 * @example
 * <button cckCollapsibleTrigger>Details<cck-collapsible-indicator /></button>
 * @cckPart indicator
 * @cckSlot default - Your own icon. When not set, the indicator draws the icon the theme names for it, else `chevron-down`.
 */
@Component({
  selector: 'cck-collapsible-indicator',
  exportAs: 'cckCollapsibleIndicator',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'root._parts().indicator.class',
    '[attr.aria-hidden]': 'root._parts().indicator["aria-hidden"]',
    '[attr.data-state]': 'root._parts().indicator["data-state"]',
  },
  template: `<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>`,
})
export class CckCollapsibleIndicator {
  protected readonly root = injectCckCollapsible('cck-collapsible-indicator');

  /** The theme's icon when registered, else the default; drawn when you give no content. */
  protected readonly iconName = injectPartIconName(collapsibleAnatomy.block, 'indicator');

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().indicator);
  }
}
