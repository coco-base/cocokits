import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { afterReplay, bindAttrs, listenLast } from '@cocokits/angular-core';
import { injectCckCollapsible } from './collapsible';

/**
 * The button that shows and hides the content, on a native `<button>`. Enter and Space work through the native click.
 *
 * Put it anywhere inside the `cck-collapsible`; a root can hold several. To use it with another component, put both on one element, like `<button cckButton cckCollapsibleTrigger>`. A button with only an icon needs an `aria-label`.
 *
 * @example
 * <button cckCollapsibleTrigger>Details<cck-collapsible-indicator /></button>
 * @cckPart trigger
 * @cckSlot default - The label of the button, and the indicator. When not set, the button is empty, so name it with `aria-label`.
 */
@Directive({
  selector: 'button[cckCollapsibleTrigger]',
  exportAs: 'cckCollapsibleTrigger',
  host: {
    '[class]': 'root._parts().trigger.class',
    '(click)': 'replayed($event)',
    '[attr.type]': 'root._parts().trigger.type',
    '[attr.aria-expanded]': 'root._parts().trigger["aria-expanded"]',
    '[attr.aria-controls]': 'root._parts().trigger["aria-controls"]',
    '[attr.disabled]': 'root._parts().trigger.disabled ? "" : null',
    '[attr.data-state]': 'root._parts().trigger["data-state"]',
    '[attr.data-disabled]': 'root._parts().trigger["data-disabled"] ?? null',
  },
})
export class CckCollapsibleTrigger {
  protected readonly root = injectCckCollapsible('cckCollapsibleTrigger');

  constructor() {
    const element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
    this.root._triggers.add(element);
    inject(DestroyRef).onDestroy(() => {
      this.root._triggers.delete(element);
    });
    bindAttrs(element, () => this.root._theme().trigger);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the toggle.
    listenLast(element, 'click', this.activate);
  }

  private readonly activate = (event: Event): void => {
    this.root._parts().trigger.onClick(event);
  };

  /** A click made before hydration reaches only a `host` listener; `listenLast` does not see it. */
  protected replayed(event: Event): void {
    afterReplay(event, this.activate);
  }
}
