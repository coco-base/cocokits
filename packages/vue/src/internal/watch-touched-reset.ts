import { watch } from 'vue';

/**
 * Lets a control show its value again when the app resets its form from code: the `touched` it passes goes from `true`
 * back to `false`. What the user typed may not be in the value, so the value may not change then. Never while the user
 * is in the control. Call it in `setup`.
 *
 * @internal
 * @param touched - The `touched` of the app; `undefined` when it passes none.
 * @param isInside - Whether the user is in the control.
 * @param showValue - Shows the value again. It reports nothing.
 */
export function watchTouchedReset(
  touched: () => boolean | undefined,
  isInside: () => boolean,
  showValue: () => void,
): void {
  watch(touched, (now, before) => {
    if (before === true && now === false && !isInside()) showValue();
  });
}
