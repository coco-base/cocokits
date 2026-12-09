import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getAlertProps } from '@cocokits/machines/alert';
import { injectCckAlert } from './alert';

/**
 * The short line that says what happened. Put the attribute on the element you choose; for a heading write `<h3 cckAlertTitle>`. The alert is not named from it: a live region reads its whole content.
 *
 * @example
 * <h3 cckAlertTitle>Payment failed</h3>
 * @cckPart title
 * @cckSlot default - The text of the title. When not set, the title is empty.
 */
@Directive({
  selector: '[cckAlertTitle]',
  exportAs: 'cckAlertTitle',
  host: {
    '[class]': 'props.class',
  },
})
export class CckAlertTitle {
  protected readonly props = getAlertProps().title;

  constructor() {
    const root = injectCckAlert('[cckAlertTitle]');
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().title);
  }
}
