import { DestroyRef, Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckToastContext } from './toast-context';

/**
 * The text of the message. A screen reader reads it with the title. While it is on the page, the toast points at it
 * with `aria-describedby`; a toast without a title is named by it.
 *
 * @example
 * <cck-toast-description>Your profile is up to date.</cck-toast-description>
 * @cckPart description
 * @cckSlot default - The text of the description. When not set, the description is empty.
 */
@Directive({
  selector: 'cck-toast-description',
  exportAs: 'cckToastDescription',
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
  },
})
export class CckToastDescription {
  private readonly context = injectCckToastContext('cck-toast-description');
  protected readonly props = computed(() => this.context._parts().description);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.context._descriptions.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => {
      this.context._descriptions.update((count) => count - 1);
    });
    bindAttrs(element, () => this.context._theme().description);
  }
}
