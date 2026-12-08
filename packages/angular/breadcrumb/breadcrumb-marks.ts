import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { breadcrumbAnatomy } from '@cocokits/machines/breadcrumb';
import { injectCckBreadcrumb } from './breadcrumb';

/**
 * The mark between two items, on a native `<li>`. It is decorative, so it has `aria-hidden="true"`. Leave it empty to draw the icon the theme names for it, else `chevron-right`, or put your own text or icon in it.
 *
 * @example
 * <li cckBreadcrumbSeparator></li>
 * @example
 * <li cckBreadcrumbSeparator>/</li>
 * @cckPart separator
 * @cckSlot default - The mark. When not set, the separator draws its icon.
 */
@Component({
  selector: 'li[cckBreadcrumbSeparator]',
  exportAs: 'cckBreadcrumbSeparator',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: { '[class]': 'props().class', '[attr.aria-hidden]': 'props()["aria-hidden"]' },
  template: `<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>`,
})
export class CckBreadcrumbSeparator {
  private readonly root = injectCckBreadcrumb('li[cckBreadcrumbSeparator]');
  protected readonly props = computed(() => this.root._parts().separator);
  /** The theme's icon when registered, else the default; drawn when you give no content. */
  protected readonly iconName = injectPartIconName(breadcrumbAnatomy.block, 'separator');

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().separator);
  }
}

/**
 * The mark for pages you left out. It is decorative, so it has `aria-hidden="true"`. Leave it empty to draw the icon the theme names for it, else `more`, or put your own content in it.
 *
 * @remarks Put it in a control that opens the hidden pages, and name that control with `aria-label`. An ellipsis with no control hides the pages from everyone.
 *
 * @example
 * <li cckBreadcrumbItem><button type="button" aria-label="Show 2 hidden pages"><cck-breadcrumb-ellipsis /></button></li>
 * @cckPart ellipsis
 * @cckSlot default - The mark. When not set, the ellipsis draws its icon.
 */
@Component({
  selector: 'cck-breadcrumb-ellipsis',
  exportAs: 'cckBreadcrumbEllipsis',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: { '[class]': 'props().class', '[attr.aria-hidden]': 'props()["aria-hidden"]' },
  template: `<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>`,
})
export class CckBreadcrumbEllipsis {
  private readonly root = injectCckBreadcrumb('cck-breadcrumb-ellipsis');
  protected readonly props = computed(() => this.root._parts().ellipsis);
  /** The theme's icon when registered, else the default; drawn when you give no content. */
  protected readonly iconName = injectPartIconName(breadcrumbAnatomy.block, 'ellipsis');

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().ellipsis);
  }
}
