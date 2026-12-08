import { onMounted, watch, type ComputedRef } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';

const cellTriggerClass = calendarAnatomy.classes.cellTrigger;

const isCellTrigger = (target: EventTarget | null): boolean =>
  target instanceof Element && target.matches(`.${cellTriggerClass}`);

/** Moves the DOM focus onto the cell that holds the focus stop. */
export function focusTabStop(root: Element | null): void {
  const stop = root?.querySelector<HTMLElement>(`.${cellTriggerClass}[tabindex="0"]`);
  if (stop && document.activeElement !== stop) stop.focus();
}

/** What {@link useCalendarFocus} gives the root element. */
export interface CalendarFocus {
  /** Notes whether a cell button has the focus. */
  readonly onFocusin: (event: FocusEvent) => void;
  /** Forgets it when the focus leaves the calendar. */
  readonly onFocusout: (event: FocusEvent) => void;
}

/**
 * Keeps the DOM focus on the focused date: when a cell had the focus and the focused date, the view or the visible
 * month changes (by the user or by the parent), the focus moves to the cell that now holds the focus stop. A focus
 * on a button or outside the calendar stays where it is. `initialFocus` moves the focus there after the first
 * render.
 *
 * @internal
 * @param getRoot - The root element of the calendar, `null` before it is mounted.
 * @param focusKey - A value that changes when the focused date, the view or the visible month changes.
 * @param initialFocus - Whether to focus the cell after the first render.
 * @returns The handlers for the root element.
 */
export function useCalendarFocus(
  getRoot: () => Element | null,
  focusKey: ComputedRef<string>,
  initialFocus: () => boolean,
): CalendarFocus {
  let cellHadFocus = false;
  watch(
    focusKey,
    () => {
      const root = getRoot();
      const active = document.activeElement;
      // A removed cell leaves no blur event, so the flag may be stale: the focus must be on the page or in the calendar.
      if (cellHadFocus && (active === document.body || root?.contains(active) === true)) focusTabStop(root);
    },
    { flush: 'post' },
  );
  onMounted(() => {
    if (initialFocus()) focusTabStop(getRoot());
  });
  return {
    onFocusin: (event) => {
      cellHadFocus = isCellTrigger(event.target);
    },
    onFocusout: (event) => {
      const next = event.relatedTarget;
      const root = event.currentTarget;
      if (!(next instanceof Node) || !(root instanceof Node) || !root.contains(next)) cellHadFocus = false;
    },
  };
}
