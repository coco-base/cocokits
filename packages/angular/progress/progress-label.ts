import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import type { ProgressLabelProps } from '@cocokits/machines/progress';
import { injectCckProgress } from './progress';

/**
 * The text that names the progress. The progress points at it with `aria-labelledby`, so it needs no registration.
 *
 * @example
 * <cck-progress-label>Uploading photos</cck-progress-label>
 * @cckPart label
 * @cckSlot default - The text of the name. When not set, the label is empty, so name the progress with `aria-label`.
 */
@Directive({
  selector: 'cck-progress-label',
  exportAs: 'cckProgressLabel',
  host: {
    '[class]': 'parts().class',
    '[attr.id]': 'parts().id',
    '[attr.data-indeterminate]': 'parts()["data-indeterminate"]',
    '[attr.data-complete]': 'parts()["data-complete"]',
  },
})
export class CckProgressLabel {
  private readonly root = injectCckProgress('cck-progress-label');

  protected readonly parts = (): ProgressLabelProps => this.root._parts().label;

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().label);
  }
}
