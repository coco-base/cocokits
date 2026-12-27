import { isFocusable } from './press-path';

/**
 * Tells the clicks of a box around a control apart: whether the press of a click began on something in the box that takes
 * the focus itself, such as a segment. Call the returned function for each `mousedown` and each `click` of the box.
 *
 * @remarks
 * A press that ends on another element than it began on sends its click to the closest element around both. The box then
 * gets a click that looks like one on its empty space, but the user selected text in a segment and wants to stay there.
 * A click without a press before it, such as one made by code, did not begin on anything.
 *
 * @returns A function that takes the event and the box. For a `mousedown` it returns `false`.
 * @example
 * const beganOnFocusable = trackPressStart();
 * box.addEventListener('mousedown', (event) => beganOnFocusable(event, box));
 * box.addEventListener('click', (event) => {
 *   if (!beganOnFocusable(event, box)) input.focus();
 * });
 * @internal
 */
export function trackPressStart(): (event: MouseEvent, box: Element) => boolean {
  let began = false;
  const forget = (): void => {
    began = false;
  };
  return (event, box) => {
    if (event.type !== 'mousedown') {
      const result = began;
      forget();
      return result;
    }
    const path = event.composedPath();
    began = path.slice(0, path.indexOf(box)).some(isFocusable);
    // The click follows its `mouseup` at once. A press that ends outside the box sends the box none.
    if (began) box.ownerDocument.addEventListener('mouseup', () => setTimeout(forget), { capture: true, once: true });
    return false;
  };
}
