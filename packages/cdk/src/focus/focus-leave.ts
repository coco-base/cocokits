import { deepActiveElement } from '../deep-active-element';

/**
 * Runs a task when focus leaves a group of elements. Call it from a `focusout` listener.
 *
 * @remarks
 * A browser reports no `relatedTarget` when code moves focus with `focus()`, so a move between two elements of the
 * group looks like a leave. With no `relatedTarget` the check waits until the code that moved focus has finished, and
 * reads the focused element then.
 *
 * @param event - The `focusout` event.
 * @param isInside - Whether a node belongs to the group.
 * @param leave - The task to run when focus is no longer in the group.
 * @example
 * element.addEventListener('focusout', (event) => {
 *   whenFocusLeaves(event, (node) => node instanceof Node && element.contains(node), () => save());
 * });
 */
export function whenFocusLeaves(
  event: FocusEvent,
  isInside: (node: EventTarget | null) => boolean,
  leave: () => void,
): void {
  if (isInside(event.relatedTarget)) return;
  const doc = event.target instanceof Node ? event.target.ownerDocument : null;
  if (event.relatedTarget !== null || doc === null) {
    leave();
    return;
  }
  queueMicrotask(() => {
    if (!isInside(deepActiveElement(doc))) leave();
  });
}
