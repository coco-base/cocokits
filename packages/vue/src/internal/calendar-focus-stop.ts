import { deepActiveElement } from '@cocokits/cdk/focus';
import { calendarAnatomy } from '@cocokits/machines/calendar';

const cellTriggerClass = calendarAnatomy.classes.cellTrigger;

/** Checks by `nodeType`, not `instanceof`: an element of another document or window is not an `Element` here. */
export const isCellTrigger = (target: EventTarget | null): boolean =>
  target !== null && (target as Node).nodeType === 1 && (target as Element).matches(`.${cellTriggerClass}`);

/**
 * Moves the DOM focus onto the cell that holds the focus stop, with the options of the native `focus`. Returns `false`
 * when there is no such cell.
 */
export function focusTabStop(root: Element | null, options?: FocusOptions): boolean {
  const stop = root?.querySelector<HTMLElement>(`.${cellTriggerClass}[tabindex="0"]`);
  if (!stop) return false;
  if (deepActiveElement(stop.ownerDocument) !== stop) stop.focus(options);
  return true;
}
