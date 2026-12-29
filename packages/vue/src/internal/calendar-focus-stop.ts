import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { calendarAnatomy } from '@cocokits/machines/calendar';

const cellTriggerClass = calendarAnatomy.classes.cellTrigger;

/** Checks by `nodeType`, not `instanceof`: an element of another document or window is not an `Element` here. */
export const isCellTrigger = (target: EventTarget | null): boolean =>
  target !== null && (target as Node).nodeType === 1 && (target as Element).matches(`.${cellTriggerClass}`);

/**
 * Moves the DOM focus onto the cell that holds the focus stop. Returns `false` when there is no such cell. Without a
 * `focus` of its own, the focus waits while the user is in the page around a frame.
 */
export function focusTabStop(root: Element | null, focus: (stop: HTMLElement) => void = moveFocusInFrame): boolean {
  const stop = root?.querySelector<HTMLElement>(`.${cellTriggerClass}[tabindex="0"]`);
  if (!stop) return false;
  if (deepActiveElement(stop.ownerDocument) !== stop) focus(stop);
  return true;
}
