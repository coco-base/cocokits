import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getAlertProps } from '@cocokits/machines/alert';
import { injectCckAlert } from './alert';

/**
 * The longer text of the alert. It can hold a list or links.
 *
 * @example
 * <cck-alert-description>Your changes are stored.</cck-alert-description>
 * @cckPart description
 * @cckSlot default - The text. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-alert-description',
  exportAs: 'cckAlertDescription',
  host: {
    '[class]': 'props.class',
  },
})
export class CckAlertDescription {
  protected readonly props = getAlertProps().description;

  constructor() {
    const root = injectCckAlert('cck-alert-description');
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().description);
  }
}
