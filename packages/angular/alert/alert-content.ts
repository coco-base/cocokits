import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getAlertProps } from '@cocokits/machines/alert';
import { injectCckAlert } from './alert';

/**
 * Wraps the title, the description and, when you write them inside it, the actions. Actions inside the content sit under the text.
 *
 * @example
 * <cck-alert-content>...</cck-alert-content>
 * @cckPart content
 * @cckSlot default - The title, the description and the actions. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-alert-content',
  exportAs: 'cckAlertContent',
  host: {
    '[class]': 'props.class',
  },
})
export class CckAlertContent {
  protected readonly props = getAlertProps().content;

  constructor() {
    const root = injectCckAlert('cck-alert-content');
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().content);
  }
}
