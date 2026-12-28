/**
 * Whether the element itself has the focus, also inside a closed shadow root.
 *
 * @param element - The element to ask about.
 * @returns `false` too when an element inside it has the focus.
 * @example
 * const input = document.querySelector('input')!;
 * console.log(isFocused(input));
 * @internal
 */
export function isFocused(element: Element): boolean {
  return (element.getRootNode() as Document | ShadowRoot).activeElement === element;
}
