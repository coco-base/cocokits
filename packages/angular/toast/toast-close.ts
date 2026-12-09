import { Component, ElementRef, HostAttributeToken, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs, injectPartIconName, listenLast } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { toastAnatomy } from '@cocokits/machines/toast';
import { injectCckToastContext } from './toast-context';

/**
 * A button that closes the toast, on a native `<button>`. Without content it draws the icon your theme names in
 * `components.toast.icons.close`, else the default `close`, and is named "Close" (`labels.close` of the Toast config).
 *
 * @remarks Name a close button that has your own content with a static `aria-label` or `aria-labelledby`.
 * The default name applies only when you give none.
 *
 * @example
 * <button cckToastClose></button>
 * @cckPart close
 * @cckSlot default - The content of the button. When not set, the button shows the close icon.
 */
@Component({
  selector: 'button[cckToastClose]',
  exportAs: 'cckToastClose',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.aria-label]': 'label()',
  },
  template: `<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>`,
})
export class CckToastClose {
  private readonly context = injectCckToastContext('button[cckToastClose]');
  private readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  private readonly named =
    this.ownLabel !== null || inject(new HostAttributeToken('aria-labelledby'), { optional: true }) !== null;
  protected readonly props = computed(() => this.context._parts().close);
  protected readonly label = computed(() => (this.named ? this.ownLabel : this.props()['aria-label']));
  protected readonly iconName = injectPartIconName(toastAnatomy.block, 'close');

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.context._theme().close);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the close.
    listenLast(element, 'click', (event) => {
      this.props().onClick(event);
    });
  }
}
