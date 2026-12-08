'use client';

import { useRef, type FocusEvent, type RefObject } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

const cellTriggerClass = calendarAnatomy.classes.cellTrigger;

const isCellTrigger = (target: EventTarget): boolean =>
  target instanceof Element && target.matches(`.${cellTriggerClass}`);

/** Moves the DOM focus onto the cell that holds the focus stop. */
export function focusTabStop(root: HTMLElement | null): void {
  const stop = root?.querySelector<HTMLElement>(`.${cellTriggerClass}[tabindex="0"]`);
  if (stop && document.activeElement !== stop) stop.focus();
}

/** What {@link useCalendarFocus} gives the root element. */
export interface CalendarFocus {
  /** The root element, to put on a ref. */
  readonly rootRef: RefObject<HTMLElement | null>;
  /** Handlers that follow where the focus is. */
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
}

/**
 * Keeps the DOM focus on the focused date: when a cell had the focus and the focused date, the view or the visible
 * month changes (by the user or by the parent), the focus moves to the cell that now holds the focus stop. A focus
 * on a button or outside the calendar stays where it is. `autoFocus` moves the focus there after the first render.
 *
 * @param focusKey - A value that changes when the focused date, the view or the visible month changes.
 * @param autoFocus - Whether to focus the cell after the first render.
 */
export function useCalendarFocus(focusKey: string, autoFocus: boolean): CalendarFocus {
  const rootRef = useRef<HTMLElement | null>(null);
  const cellHadFocus = useRef(false);
  const lastKey = useRef(focusKey);

  useIsomorphicLayoutEffect(() => {
    if (lastKey.current === focusKey) return;
    lastKey.current = focusKey;
    const active = document.activeElement;
    // A removed cell leaves no blur event, so the flag may be stale: the focus must be on the page or in the calendar.
    if (cellHadFocus.current && (active === document.body || rootRef.current?.contains(active) === true)) {
      focusTabStop(rootRef.current);
    }
  });

  useIsomorphicLayoutEffect(() => {
    if (autoFocus) focusTabStop(rootRef.current);
  }, [autoFocus]);

  return {
    rootRef,
    onFocus: (event) => {
      cellHadFocus.current = isCellTrigger(event.target);
    },
    onBlur: (event) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || !event.currentTarget.contains(next)) cellHadFocus.current = false;
    },
  };
}
