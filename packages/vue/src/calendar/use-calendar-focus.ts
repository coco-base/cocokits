import { onMounted, watch, type ComputedRef } from 'vue';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { containsDeep } from '@cocokits/utils';
import { focusTabStop, isCellTrigger } from '../internal/calendar-focus-stop';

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
  let cellHadFocusBeforeRender = false;
  // Chromium sends `focusout` while the render removes the focused cell, so the flag is read before the render.
  watch(
    focusKey,
    () => {
      cellHadFocusBeforeRender = cellHadFocus;
    },
    { flush: 'pre' },
  );
  watch(
    focusKey,
    () => {
      const root = getRoot();
      if (!root) return;
      const active = deepActiveElement(root.ownerDocument);
      // Firefox and WebKit send no event for a removed cell, so the flag may be stale: the focus must be in the
      // calendar or have fallen back to the page (the body, or the shadow host that holds the calendar).
      const onPage = active === root.ownerDocument.body || (active !== null && containsDeep(active, root));
      if (cellHadFocusBeforeRender && (onPage || containsDeep(root, active))) focusTabStop(root);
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
      if (!containsDeep(event.currentTarget as Node, event.relatedTarget as Node | null)) cellHadFocus = false;
    },
  };
}
