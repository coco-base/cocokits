import { shadowRootsAround } from './shadow-roots';

/**
 * Finds the element that has focus in a document, looking through open shadow roots and through the closed ones around
 * the known nodes. A closed root shows itself only to a node in it.
 *
 * @param doc - The document to read.
 * @param known - Nodes that can be in a closed root, such as a trigger, or such a root itself.
 * @returns The focused element, or `null` when the document has none.
 * @example
 * const trigger = document.querySelector('button');
 * console.log(focusedElement(document, [trigger])?.localName);
 * @internal
 */
export function focusedElement(doc: Document, known: readonly (Node | null | undefined)[]): Element | null {
  let active = doc.activeElement;
  // A node that left the document gives no root that is around the focus.
  const rootOf = (host: Element): ShadowRoot | undefined =>
    host.shadowRoot ?? known.flatMap(shadowRootsAround).find((root) => root.host === host);
  for (let inner = active; inner; inner = rootOf(inner)?.activeElement ?? null) active = inner;
  return active;
}

/**
 * Finds the element that has focus in a document, looking through open shadow roots.
 *
 * @param doc - The document to read.
 * @returns The focused element, or `null` when the document has none.
 * @example
 * const active = deepActiveElement(document);
 * console.log(active?.localName);
 */
export function deepActiveElement(doc: Document): Element | null {
  return focusedElement(doc, []);
}
