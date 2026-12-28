import { deepActiveElement } from '@cocokits/cdk/focus';
import { calendarAnatomy } from '@cocokits/machines/calendar';

/**
 * Moves the DOM focus onto the cell of a calendar that holds the focus stop.
 *
 * @param root - The root of the calendar, or an element around it.
 * @param options - The options of the native `focus()`.
 * @returns Whether there is such a cell.
 */
export function focusTabStop(root: HTMLElement | null, options?: FocusOptions): boolean {
  const stop = root?.querySelector<HTMLElement>(`.${calendarAnatomy.classes.cellTrigger}[tabindex="0"]`);
  if (!stop) return false;
  if (deepActiveElement(stop.ownerDocument) !== stop) stop.focus(options);
  return true;
}
