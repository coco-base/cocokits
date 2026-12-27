import { TABBABLE } from './tabbables';

/** Whether the target is an element, seen from any document. */
export function isElement(node: EventTarget): node is HTMLElement {
  return (node as Node).nodeType === 1;
}

/** Whether the element takes the focus itself; a disabled one counts. */
export function isFocusable(node: EventTarget): node is HTMLElement {
  return isElement(node) && node.matches(TABBABLE);
}

/** Whether the press can start a drag, which a prevented press cannot. The attribute: an `<img>` icon has the property by default. */
export function startsDrag(path: readonly EventTarget[]): boolean {
  return path.some((node) => isElement(node) && node.matches('[draggable="true"]'));
}
