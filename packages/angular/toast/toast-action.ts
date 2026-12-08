import { Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs, listenLast } from '@cocokits/angular-core';
import { injectCckToastContext } from './toast-context';

/**
 * The one thing the user can do about the message, on a native `<button>`. A press runs the action: `onAction()` of the
 * ref emits, then the toast closes. Call `event.preventDefault()` in your own click listener to keep the toast open.
 *
 * @remarks A user who misses the toast needs a second way to do the same. Set `actionAltText` in the options so a
 * screen reader reads it with the message, or offer the action elsewhere on the page.
 *
 * @example
 * <button cckToastAction>Undo</button>
 * @cckPart action
 * @cckSlot default - The label of the button. When not set, the button is empty, so give it a label.
 */
@Directive({
  selector: 'button[cckToastAction]',
  exportAs: 'cckToastAction',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
  },
})
export class CckToastAction {
  private readonly context = injectCckToastContext('button[cckToastAction]');
  protected readonly props = computed(() => this.context._parts().action);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.context._theme().action);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the action.
    listenLast(element, 'click', (event) => {
      if (!event.defaultPrevented) this.context._ref._action();
      this.props().onClick(event);
    });
  }
}
