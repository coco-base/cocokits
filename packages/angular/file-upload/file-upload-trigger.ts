import { Directive, ElementRef, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { CckFileUpload } from './file-upload';

/**
 * The button that opens the file dialog of the File upload it stands in. Write it on a native `<button>`, or on a `cckButton`.
 * Enter and Space work through the native click.
 *
 * @remarks It is natively disabled while the File upload is disabled. While the File upload is read-only it keeps the focus, has `aria-disabled="true"` and opens nothing.
 * A trigger outside a `cck-file-upload` throws. Put it anywhere inside the root; it usually stands inside a dropzone.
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
    '(click)': 'onClick($event)',
  },
})
export class CckFileUploadTrigger {
  private readonly root = inject(CckFileUpload);
  protected readonly props = computed(() => this.root._parts().trigger);

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.root._theme().trigger);
  }

  protected onClick(event: Event): void {
    if (this.root._locked()) {
      event.preventDefault();
      return;
    }
    this.root._openDialog();
  }
}
