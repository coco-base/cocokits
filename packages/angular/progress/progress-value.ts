import { Component, ElementRef, ViewEncapsulation, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import type { ProgressValuePartProps } from '@cocokits/machines/progress';
import { injectCckProgress } from './progress';

/**
 * The value text of the progress, such as `42%`. It is hidden from assistive technology: the same text is the `aria-valuetext` of the progress. Content you write inside it replaces the text and leaves `aria-valuetext` as it is.
 *
 * @example
 * <cck-progress-value />
 * @cckPart value
 * @cckSlot default - Your own content. When not set, the value text.
 */
@Component({
  selector: 'cck-progress-value',
  exportAs: 'cckProgressValue',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'parts().class',
    '[attr.aria-hidden]': 'parts()["aria-hidden"]',
    '[attr.data-indeterminate]': 'parts()["data-indeterminate"]',
    '[attr.data-complete]': 'parts()["data-complete"]',
  },
  template: `<ng-content>{{ parts().text }}</ng-content>`,
})
export class CckProgressValue {
  private readonly root = injectCckProgress('cck-progress-value');

  protected readonly parts = (): ProgressValuePartProps => this.root._parts().value;

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().value);
  }
}
