import { Directive, computed, inject, input } from '@angular/core';
import { themeAttrs } from '@cocokits/angular-core';
import { alertAnatomy, getAlertProps, type AlertRole } from '@cocokits/machines/alert';

/** The role of the alert box: `'alert'`, `'status'` or `'none'`. */
export type CckAlertRole = AlertRole;

/**
 * A static message box in the page: an optional icon, a title, a description and optional actions, all written by you. Nothing pops up, nothing closes by itself and the alert has no state. To remove it, render it or not with your own condition.
 *
 * By default the box has `role="alert"`, so a screen reader reads it at once when it is inserted or its text changes. Colour alone says nothing: say "Error" or "Saved" in the title or the text. An alert that is on the page from the start is not announced. The alert never takes focus.
 *
 * @example
 * <cck-alert role="status">
 *   <cck-alert-icon><cck-svg-icon iconName="info" /></cck-alert-icon>
 *   <cck-alert-content>
 *     <div cckAlertTitle>Saved</div>
 *     <cck-alert-description>Your changes are stored.</cck-alert-description>
 *     <cck-alert-actions><button cckButton>Undo</button></cck-alert-actions>
 *   </cck-alert-content>
 * </cck-alert>
 * @cckPart root
 * @cckSlot default - The icon, the content and, when they sit at the end of the row, the actions. When not set, the alert is empty.
 */
@Directive({
  selector: 'cck-alert',
  exportAs: 'cckAlert',
  host: {
    '[class]': 'parts().root.class',
    '[attr.role]': 'parts().root.role ?? null',
  },
})
export class CckAlert {
  /**
   * The role of the box. The default makes a screen reader read the box at once, so a message that can wait takes `'status'`.
   *
   * Pick `'alert'` for an error, a warning or a result the user must not miss. Pick `'status'` for a message such as "Saved" or a tip; keep it mounted and change its text. Pick `'none'` for text that never changes or an alert inside another live region. A static `role="status"` on the tag sets the input. When not set, the box has the `alert` role.
   *
   * @cckValue alert - Urgent: read at once when the box is inserted or its text changes. This is the default.
   * @cckValue status - Not urgent: a polite live region. Keep it mounted and change its text.
   * @cckValue none - No role: text that never changes, or a box inside another live region.
   * @defaultValue 'alert'
   * @cckSemantic alert.role
   */
  readonly role = input<CckAlertRole>('alert');

  /** The props of the parts, from the machine. @internal */
  protected readonly parts = computed(() => getAlertProps({ role: this.role() }));

  /**
   * The theme records of the parts. The root's record is applied to the host; the other parts bind their own.
   * @internal
   */
  readonly _theme = themeAttrs(alertAnatomy);
}

/**
 * Finds the alert root of a part, or fails with a clear message.
 * @internal
 */
export function injectCckAlert(selector: string): CckAlert {
  const root = inject(CckAlert, { optional: true });
  if (!root) throw new Error(`CocoKits: ${selector} must be placed inside a cck-alert.`);
  return root;
}
