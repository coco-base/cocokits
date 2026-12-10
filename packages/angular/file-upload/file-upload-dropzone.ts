import { DestroyRef, Directive, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { createFileDropzone } from '@cocokits/machines/file-upload';
import { CckFileUpload } from './file-upload';

/**
 * An area that takes dropped files and adds them to the File upload it stands in, by the same checks as a pick.
 * While a drag that carries files is over it, it has `data-dragging`.
 *
 * @remarks When it is certain that no dragged file fits `accept`, it also has `data-drag-reject`.
 * It has no role and takes no focus, and a click on it does nothing. Put a `cckFileUploadTrigger` inside it, so keyboard users can choose files too.
 * A dropzone outside a `cck-file-upload` throws. A disabled or read-only File upload takes no drop.
 *
 * @example
 * <cck-file-upload aria-label="Attachments">
 *   <cck-file-upload-dropzone>
 *     Drop files here or <button type="button" cckFileUploadTrigger>browse</button>
 *   </cck-file-upload-dropzone>
 * </cck-file-upload>
 * @cckPart dropzone
 * @cckSlot default - The content of the zone. When not set, the zone is empty.
 */
@Directive({
  selector: 'cck-file-upload-dropzone',
  exportAs: 'cckFileUploadDropzone',
  host: {
    '[class]': 'props().class',
    '[attr.data-dragging]': 'props()["data-dragging"]',
    '[attr.data-drag-reject]': 'props()["data-drag-reject"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[attr.data-readonly]': 'props()["data-readonly"]',
  },
})
export class CckFileUploadDropzone {
  private readonly root = inject(CckFileUpload);
  private readonly drag = signal({ dragging: false, rejected: false });
  protected readonly props = computed(() => this.root._dropzoneProps(this.drag().dragging, this.drag().rejected));

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    bindAttrs(element, () => this.root._theme().dropzone);
    afterNextRender(() => {
      const zone = createFileDropzone(element, {
        isDisabled: () => this.root._parts().control.disabled === true,
        isReadOnly: () => this.root._parts().control.readOnly === true,
        getAccept: () => this.root._accept(),
        onDragChange: (state) => {
          this.drag.set(state);
        },
        onDrop: (files, event) => {
          this.root._addFiles(files, 'drop', event);
        },
      });
      destroyRef.onDestroy(() => {
        zone.destroy();
      });
    });
  }
}
