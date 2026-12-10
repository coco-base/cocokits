import { DestroyRef, Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckToastContext } from './toast-context';

/**
 * The short name of the message. While it is on the page, the toast points at it with `aria-labelledby`.
 *
 * @example
 * <cck-toast-title>Changes saved</cck-toast-title>
 * @cckPart title
 * @cckSlot default - The text of the title. When not set, the title is empty.
 */
@Directive({
  selector: 'cck-toast-title',
  exportAs: 'cckToastTitle',
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
  },
})
export class CckToastTitle {
  private readonly context = injectCckToastContext('cck-toast-title');
  protected readonly props = computed(() => this.context._parts().title);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.context._titles.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => {
      this.context._titles.update((count) => count - 1);
    });
    bindAttrs(element, () => this.context._theme().title);
  }
}
