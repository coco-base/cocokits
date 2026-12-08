import { Component, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs, themeAttrs } from '@cocokits/angular-core';
import { getToastProps, toastAnatomy } from '@cocokits/machines/toast';
import { CCK_TOAST_STACK } from './toast-context';

/**
 * The `region` landmark that holds the toasts. The service makes it and puts it in the toast layer, so authors never
 * write it. A theme sets its `data-placement` through the `placement` option of the toast.
 * @internal
 */
@Component({
  selector: 'cck-toast-viewport',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'props().class',
    '[attr.role]': 'props().role',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.tabindex]': 'props().tabIndex',
  },
  template: '',
})
export class CckToastViewport {
  private readonly stack = inject(CCK_TOAST_STACK);
  // The record of the `root` part is empty: a toast anatomy has no option on the root that the viewport could carry.
  private readonly theme = themeAttrs(toastAnatomy);
  protected readonly props = computed(
    () =>
      getToastProps(
        {
          toast: { id: '', open: true, limited: false },
          hotkey: this.stack.hotkey(),
          labels: this.stack.labels(),
        },
        () => undefined,
      ).viewport,
  );

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.theme().viewport);
  }
}
