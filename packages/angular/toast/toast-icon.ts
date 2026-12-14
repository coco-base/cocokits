import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { injectCckToastContext } from './toast-context';

/**
 * The place of the icon, before the text. Without content it shows the registered icon named by the `icon` of the
 * toast; with content it shows yours. It is always hidden from assistive technology, so the meaning must be in the
 * text.
 *
 * @example
 * <cck-toast-icon />
 * @cckPart icon
 * @cckSlot default - The icon. When not set, the part shows the icon named by the `icon` of the toast, else it is empty.
 */
@Component({
  selector: 'cck-toast-icon',
  exportAs: 'cckToastIcon',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.aria-hidden]': 'props()["aria-hidden"]',
  },
  template: `<ng-content>
    @if (iconName(); as name) {
      <cck-svg-icon [iconName]="name" />
    }
  </ng-content>`,
})
export class CckToastIcon {
  private readonly context = injectCckToastContext('cck-toast-icon');
  protected readonly props = computed(() => this.context._parts().icon);
  protected readonly iconName = computed(() => this.context._toast().icon);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.context._theme().icon);
  }
}
