import { Directive, TemplateRef, inject } from '@angular/core';

/**
 * The content of the trigger icon of a Time picker. Write it as a child of `cck-time-picker`; it replaces the icon of the theme.
 *
 * @example
 * <cck-time-picker aria-label="Start">
 *   <ng-template cckTimePickerTriggerIcon><cck-svg-icon iconName="clock" /></ng-template>
 * </cck-time-picker>
 * @cckTemplate ng-template[cckTimePickerTriggerIcon]
 */
@Directive({ selector: 'ng-template[cckTimePickerTriggerIcon]', exportAs: 'cckTimePickerTriggerIcon' })
export class CckTimePickerTriggerIcon {
  /** @internal */
  readonly _template = inject<TemplateRef<void>>(TemplateRef);
}
