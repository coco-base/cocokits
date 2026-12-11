import { DestroyRef, Directive, TemplateRef, inject } from '@angular/core';
import { CCK_DATE_PICKER } from './date-picker-host';

/**
 * Your own markup for the icon of the trigger, in place of the icon of the theme. Write it as a child of the picker.
 * The picker draws it inside the `triggerIcon` part, which stays hidden from assistive technology.
 *
 * @example
 * <cck-date-picker aria-label="Birthday">
 *   <ng-template cckDatePickerTriggerIcon><b>?</b></ng-template>
 * </cck-date-picker>
 * @cckTemplate ng-template[cckDatePickerTriggerIcon]
 */
@Directive({ selector: 'ng-template[cckDatePickerTriggerIcon]', exportAs: 'cckDatePickerTriggerIcon' })
export class CckDatePickerTriggerIcon {
  private readonly picker = inject(CCK_DATE_PICKER, { optional: true });
  private readonly template = inject<TemplateRef<void>>(TemplateRef);

  constructor() {
    if (!this.picker) {
      throw new Error(
        'CocoKits: cckDatePickerTriggerIcon must be placed inside a <cck-date-picker> or a <cck-date-range-picker>.',
      );
    }
    const host = this.picker;
    host._triggerIconTemplate.set(this.template);
    inject(DestroyRef).onDestroy(() => {
      host._triggerIconTemplate.update((current) => (current === this.template ? null : current));
    });
  }
}
