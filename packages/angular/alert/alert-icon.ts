import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getAlertProps } from '@cocokits/machines/alert';
import { injectCckAlert } from './alert';

/**
 * The place of the icon, before the text. It holds the icon you write, such as a `cck-svg-icon`. It is always hidden from assistive technology, so the meaning must be in the text.
 *
 * @example
 * <cck-alert-icon><cck-svg-icon iconName="info" /></cck-alert-icon>
 * @cckPart icon
 * @cckSlot default - The icon. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-alert-icon',
  exportAs: 'cckAlertIcon',
  host: {
    '[class]': 'props.class',
    '[attr.aria-hidden]': 'props["aria-hidden"]',
  },
})
export class CckAlertIcon {
  protected readonly props = getAlertProps().icon;

  constructor() {
    const root = injectCckAlert('cck-alert-icon');
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().icon);
  }
}
