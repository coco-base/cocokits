import { Directive, input } from '@angular/core';
import { watchLostFocus } from './lost-focus';

/**
 * The inputs that identify, name and describe a group of controls (the Radio, Checkbox and Toggle group). The group
 * gives them to its machine and renders the result on its host.
 *
 * Not for direct use or extension outside CocoKits: it is exported only because the groups are separate entry
 * points and cannot share a relative file.
 * @internal
 */
@Directive({
  host: {
    '(focusin)': 'lostFocus.focusIn($event)',
    '(focusout)': 'lostFocus.focusOut()',
  },
})
export abstract class CckControlGroupBase {
  /**
   * The `id` of the group. When not set, the group gets `<fieldId>-control` inside a form field, or no id outside one.
   * @cckSemantic none
   * @cckParity Declared as an input.
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The accessible name of the group, as `aria-label`. When not set, name the group with the label of a form field or with `aria-labelledby`.
   * @remarks Bind it as `[aria-label]`. The group does not read an `[attr.aria-label]` binding.
   * @cckSemantic none
   * @cckParity Declared as an input.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the group, as `aria-labelledby`. When not set, the label of the form field names the group, unless `aria-label` is set.
   * @remarks Bind it as `[aria-labelledby]`. The group does not read an `[attr.aria-labelledby]` binding.
   * @cckSemantic none
   * @cckParity Declared as an input.
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The ids of the elements that describe the group, as `aria-describedby`. When not set, the group has no description of its own.
   * @remarks Inside a form field, the field adds the ids of its hints and errors after yours. Bind it as `[aria-describedby]`. The group does not read an `[attr.aria-describedby]` binding.
   * @cckSemantic none
   * @cckParity Declared as an input.
   */
  readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  /** Sends the blur that Firefox and WebKit do not report, for a control of the group that was disabled. */
  protected readonly lostFocus = watchLostFocus((element) => element.matches(':disabled'));
}
