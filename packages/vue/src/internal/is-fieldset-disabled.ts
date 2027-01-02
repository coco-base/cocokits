import { createFormParticipation } from '@cocokits/cdk/form-control';

/**
 * Whether a `fieldset` around the element disables it now. It works for any element, also one that `:disabled` never
 * matches, and respects the first `legend`. A control hears the same fact from `useFormParticipation`, but only after
 * its first render.
 *
 * @internal
 * @param element - The element in the document, or `null`.
 * @returns `true` when a `fieldset` disables it.
 */
export function isFieldsetDisabled(element: HTMLElement | null): boolean {
  if (element === null) return false;
  let isDisabled = false;
  createFormParticipation({
    element,
    getForm: () => null,
    onFieldsetDisabledChange: (disabled) => {
      isDisabled = disabled;
    },
  }).destroy();
  return isDisabled;
}
