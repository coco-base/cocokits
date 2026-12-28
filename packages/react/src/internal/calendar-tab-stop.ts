import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { calendarAnatomy } from '@cocokits/machines/calendar';

/**
 * Moves the DOM focus onto the cell of a calendar that holds the focus stop.
 *
 * @param root - The root of the calendar, or an element around it.
 * @returns Whether there is such a cell.
 */
export function focusTabStop(root: HTMLElement | null): boolean {
  const stop = root?.querySelector<HTMLElement>(`.${calendarAnatomy.classes.cellTrigger}[tabindex="0"]`);
  if (!stop) return false;
  if (deepActiveElement(stop.ownerDocument) !== stop) moveFocusInFrame(stop);
  return true;
}
