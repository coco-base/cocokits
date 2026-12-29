import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { calendarAnatomy } from '@cocokits/machines/calendar';

/**
 * Moves the DOM focus onto the cell of a calendar that holds the focus stop.
 *
 * @param root - The root of the calendar, or an element around it.
 * @param focus - Focuses the cell. When not set, the focus waits while the user is in the page around a frame.
 * @returns Whether there is such a cell.
 */
export function focusTabStop(root: HTMLElement | null, focus: (stop: HTMLElement) => void = moveFocusInFrame): boolean {
  const stop = root?.querySelector<HTMLElement>(`.${calendarAnatomy.classes.cellTrigger}[tabindex="0"]`);
  if (!stop) return false;
  if (deepActiveElement(stop.ownerDocument) !== stop) focus(stop);
  return true;
}
