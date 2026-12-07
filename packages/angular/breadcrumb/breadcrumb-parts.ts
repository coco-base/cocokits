import { Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckBreadcrumb } from './breadcrumb';

/**
 * The ordered trail, on a native `<ol>`. Put items and separators in it, and nothing else.
 *
 * @example
 * <ol cckBreadcrumbList>...</ol>
 * @cckPart list
 * @cckSlot default - The items and separators. When not set, the list is empty.
 */
@Directive({
  selector: 'ol[cckBreadcrumbList]',
  exportAs: 'cckBreadcrumbList',
  host: { '[class]': 'props().class' },
})
export class CckBreadcrumbList {
  private readonly root = injectCckBreadcrumb('ol[cckBreadcrumbList]');
  protected readonly props = computed(() => this.root._parts().list);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().list);
  }
}

/**
 * One step of the trail, on a native `<li>`. It holds one link, the current page, or the ellipsis with your control around it.
 *
 * @example
 * <li cckBreadcrumbItem><a cckBreadcrumbLink href="/">Home</a></li>
 * @cckPart item
 * @cckSlot default - The link, the page or the ellipsis. When not set, the item is empty.
 */
@Directive({
  selector: 'li[cckBreadcrumbItem]',
  exportAs: 'cckBreadcrumbItem',
  host: { '[class]': 'props().class' },
})
export class CckBreadcrumbItem {
  private readonly root = injectCckBreadcrumb('li[cckBreadcrumbItem]');
  protected readonly props = computed(() => this.root._parts().item);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().item);
  }
}

/**
 * A link to a parent page, on a native `<a>`. It stays a native link, so it can carry `href` or `routerLink`.
 *
 * @remarks A link that holds only an icon needs an `aria-label`.
 *
 * @example
 * <a cckBreadcrumbLink routerLink="/orders">Orders</a>
 * @cckPart link
 * @cckSlot default - The text of the link. When not set, the link is empty, so name it with `aria-label`.
 */
@Directive({
  selector: 'a[cckBreadcrumbLink]',
  exportAs: 'cckBreadcrumbLink',
  host: { '[class]': 'props().class' },
})
export class CckBreadcrumbLink {
  private readonly root = injectCckBreadcrumb('a[cckBreadcrumbLink]');
  protected readonly props = computed(() => this.root._parts().link);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().link);
  }
}

/**
 * The current page, as text. It has `aria-current="page"`, it is not a link and it takes no focus.
 *
 * @example
 * <li cckBreadcrumbItem><cck-breadcrumb-page>Order 1042</cck-breadcrumb-page></li>
 * @cckPart page
 * @cckSlot default - The name of the current page. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-breadcrumb-page',
  exportAs: 'cckBreadcrumbPage',
  host: { '[class]': 'props().class', '[attr.aria-current]': 'props()["aria-current"]' },
})
export class CckBreadcrumbPage {
  private readonly root = injectCckBreadcrumb('cck-breadcrumb-page');
  protected readonly props = computed(() => this.root._parts().page);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().page);
  }
}
