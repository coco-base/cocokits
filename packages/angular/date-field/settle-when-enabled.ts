import { afterRenderEffect } from '@angular/core';
import type { SegmentedFieldContext } from '@cocokits/machines/date-field';

/**
 * Ends a visit whose end no event told, once the field is enabled again. When the window has lost the focus, the browser
 * takes the focus from a disabled segment and sends nothing. Call it in an injection context.
 *
 * @param field - The field. The field of a picker has its disabled state in the context only.
 * @param settle - Sends the missing `focusout` when the focus is gone.
 */
export function settleWhenEnabled(field: { _context(): SegmentedFieldContext }, settle: () => void): void {
  let wasDisabled = false;
  afterRenderEffect((onCleanup) => {
    const { disabled, field: formField } = field._context();
    const isDisabled = disabled === true || formField?.state?.disabled === true;
    const isEnabledAgain = wasDisabled && !isDisabled;
    wasDisabled = isDisabled;
    if (!isEnabledAgain) return;
    // An event that was heard in this task is worked off first.
    const timer = setTimeout(settle);
    onCleanup(() => {
      clearTimeout(timer);
    });
  });
}
