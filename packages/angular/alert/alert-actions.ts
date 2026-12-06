import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getAlertProps } from '@cocokits/machines/alert';
import { injectCckAlert } from './alert';

/**
 * Holds your buttons or links. Write it inside `cck-alert-content` to put the actions under the text. Write it as a child of `cck-alert` to put them at the end of the row.
 *
 * @example
 * <cck-alert-actions><button cckButton>Undo</button></cck-alert-actions>
 * @cckPart actions
 * @cckSlot default - The buttons or links. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-alert-actions',
  exportAs: 'cckAlertActions',
  host: {
    '[class]': 'props.class',
  },
})
export class CckAlertActions {
  protected readonly props = getAlertProps().actions;

  constructor() {
    const root = injectCckAlert('cck-alert-actions');
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().actions);
  }
}
