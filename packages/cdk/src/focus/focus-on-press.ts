import { isFocusable, startsDrag } from './press-path';

/** The buttons of a control. A button that opens a list can have the role `combobox`. */
const BUTTON = 'button, [role="button"], [role="combobox"]:not(input)';

/**
 * Applies the rule of a press inside a control made of segments: a button takes the focus in every browser, and the box
 * around the segments gives it to the first segment. Call it from a `mousedown` listener on the root of the control.
 *
 * @remarks
 * A prevented press is left alone. So is a press on an editable segment, on another focusable element, on a disabled
 * button, and a press that can start a drag. A segment that is not editable takes the focus itself before the browser
 * gives it, so that the focus shows. The press is not prevented there, and the text can be selected.
 *
 * @param event - The `mousedown` on the root.
 * @param root - The root of the control.
 * @param segments - The segments of the control, in order; what cannot take the focus is skipped. Without them a press
 *   on the box only keeps a focus that is inside.
 * @example
 * root.addEventListener('mousedown', (event) => {
 *   focusOnPress(event, root, segments);
 * });
 * @internal
 */
export function focusOnPress(event: MouseEvent, root: Element, segments: readonly HTMLElement[] = []): void {
  const path = event.composedPath();
  const at = path.indexOf(root);
  if (event.defaultPrevented || at < 0) return;
  const pressed = path.slice(0, at).find(isFocusable);
  if (pressed && segments.includes(pressed) && !pressed.matches('[contenteditable="true"]')) {
    pressed.focus({ preventScroll: true, focusVisible: true });
    return;
  }
  if (startsDrag(path)) return;
  if (pressed && (!pressed.matches(BUTTON) || pressed.matches(':disabled'))) return;
  const next = pressed ?? segments.find(isFocusable);
  if (!next && !root.matches(':focus-within')) return;
  event.preventDefault(); // else the browser moves the focus afterwards
  // A pressed button shows no focus ring. A segment must show that it has the focus, also one that is read-only.
  next?.focus({ preventScroll: true, focusVisible: !pressed });
}
