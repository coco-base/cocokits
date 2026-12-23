import { deepActiveElement } from '@cocokits/cdk/focus';

/** What a press gives focus to by itself. */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/**
 * Takes the focus off a segment on a press outside the field on nothing focusable. A browser puts the caret of such a
 * press into the nearest editable text, which focuses a segment again, so the default action is prevented.
 *
 * @param event - The `mousedown` on the document. A prevented one is left alone.
 * @param segments - The segment elements of the field.
 * @param belongs - Whether a node is part of the field or of the box around it.
 * @internal
 */
export function leaveOnEmptyPress(
  event: MouseEvent,
  segments: readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): void {
  const [target] = event.composedPath();
  if (event.defaultPrevented || !(target instanceof Element) || belongs(target) || target.closest(FOCUSABLE)) return;
  const active = deepActiveElement(target.ownerDocument);
  if (!(active instanceof HTMLElement) || !segments.includes(active)) return;
  event.preventDefault();
  active.blur();
}
