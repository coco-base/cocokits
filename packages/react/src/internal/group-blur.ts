import type { FocusEvent } from 'react';
import { composeEventHandlers, type EventHandler } from './compose-event-handlers';

/**
 * Makes the `onBlur` of a group: it runs when the focus leaves the group, and not when it moves to another control
 * inside. React's `onBlur` also bubbles up for a move inside, and from an overlay that a control in the group opened:
 * the focus left the group before that, when it moved into the overlay.
 *
 * @param theirs - The consumer's handler, which runs first.
 * @param ours - The handler of the group.
 * @returns The handler for the root element.
 */
export function groupBlur(
  theirs: EventHandler<FocusEvent<HTMLElement>> | undefined,
  ours: () => void,
): EventHandler<FocusEvent<HTMLElement>> {
  const onLeave = composeEventHandlers(theirs, ours);
  return (event) => {
    const { currentTarget, target, relatedTarget } = event;
    if (currentTarget.contains(target) && !currentTarget.contains(relatedTarget)) onLeave?.(event);
  };
}
