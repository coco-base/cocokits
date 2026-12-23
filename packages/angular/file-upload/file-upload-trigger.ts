import { Directive, ElementRef, computed, inject } from '@angular/core';
import { afterReplay, bindAttrs, listenLast } from '@cocokits/angular-core';
import { CckFileUpload } from './file-upload';

/**
 * The button that opens the file dialog of the File upload it stands in. Write it on a native `<button>`, or on a `cckButton`.
 * Enter and Space work through the native click.
 *
 * @remarks It is natively disabled while the File upload is disabled. While the File upload is read-only it keeps the focus, has `aria-disabled="true"` and opens nothing.
 * A trigger outside a `cck-file-upload` throws. Put it anywhere inside the root; it usually stands inside a dropzone.
 * `preventDefault()` in your `(click)` keeps the dialog closed, whatever the order of your `imports`: the trigger
 * listens after your handlers, not through a host listener.
 *
 * @example
 * <cck-file-upload aria-label="Attachments">
 *   <button type="button" cckButton cckFileUploadTrigger>Choose a file</button>
 * </cck-file-upload>
 * @cckPart trigger
 * @cckSlot default - The label of the button. When not set, the button is empty, so name it with `aria-label`.
 */
@Directive({
  selector: 'button[cckFileUploadTrigger]',
  exportAs: 'cckFileUploadTrigger',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.aria-disabled]': 'props()["aria-disabled"] ?? null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[attr.data-readonly]': 'props()["data-readonly"]',
    '(click)': 'replayed($event)',
  },
})
export class CckFileUploadTrigger {
  private readonly root = inject(CckFileUpload);
  protected readonly props = computed(() => this.root._parts().trigger);

  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement;
    bindAttrs(element, () => this.root._theme().trigger);
    // After the consumer's own click listeners, so their `preventDefault()` vetoes the dialog.
    listenLast(element, 'click', this.activate);
  }

  private readonly activate = (event: Event): void => {
    if (!event.defaultPrevented && !this.root._locked()) this.root._openDialog();
  };

  /** A click made before hydration reaches only a `host` listener; `listenLast` does not see it. */
  protected replayed(event: Event): void {
    afterReplay(event, this.activate);
  }
}
