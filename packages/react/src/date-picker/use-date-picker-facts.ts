'use client';

import { useRef, useState, type FocusEvent } from 'react';
import { createFocusVisit } from '@cocokits/cdk/focus';
import { createRangeDraft, type DatePickerValue } from '@cocokits/machines/date-picker';
import { getPressProps, type PressProps } from '../internal/use-segment-press';

/** The facts the picker tracks itself, and how to change them. */
export interface DatePickerTrackedFacts {
  /** Focus is in a segment. */
  readonly focused: boolean;
  /** Focus left the picker. */
  readonly touched: boolean;
  /** The user changed the value. */
  readonly dirty: boolean;
  /** The browser blocked a submit because a hidden input was invalid. */
  readonly blocked: boolean;
  readonly setFocused: (focused: boolean) => void;
  /** The user left the picker. */
  readonly touch: () => void;
  /** The user changed the value: a blocked submit no longer counts. */
  readonly markDirty: () => void;
  /** The browser blocked a submit. */
  readonly block: () => void;
  /** A reset: nothing is touched, dirty or blocked. */
  readonly clear: () => void;
}

/**
 * The focus, touched, dirty and blocked-submit facts of a picker.
 *
 * @returns The facts and their setters.
 */
export function useDatePickerTrackedFacts(): DatePickerTrackedFacts {
  const [focused, setFocused] = useState(false);
  const [facts, setFacts] = useState({ touched: false, dirty: false, blocked: false });
  return {
    ...facts,
    focused,
    setFocused,
    touch: () => {
      setFacts((current) => ({ ...current, touched: true }));
    },
    markDirty: () => {
      setFacts((current) => ({ ...current, dirty: true, blocked: false }));
    },
    block: () => {
      setFacts((current) => ({ ...current, blocked: true }));
    },
    clear: () => {
      setFacts({ touched: false, dirty: false, blocked: false });
    },
  };
}

/** What {@link useDatePickerEvents} needs. */
export interface DatePickerEventsInput {
  readonly range: boolean;
  /** The root element. */
  readonly getRoot: () => HTMLElement | null;
  readonly open: boolean;
  readonly value: DatePickerValue;
  readonly tracked: DatePickerTrackedFacts;
  readonly setDraft: (draft: ReturnType<typeof createRangeDraft>) => void;
  readonly onFocus: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  readonly onBlur: ((event: FocusEvent<HTMLElement>) => void) | undefined;
}

/**
 * The focus and press handlers of the root. The popup is modal: while it is open the focus is the picker's, wherever it
 * is, and closing decides whether the user left. React also sends the root the events of the popup.
 *
 * @param input - The elements, the state and the author's handlers.
 * @returns The handlers.
 */
export function useDatePickerEvents(input: DatePickerEventsInput): {
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  readonly press: PressProps;
  /** The popup has closed and the Popover has returned the focus. */
  readonly onClosed: () => void;
} {
  const { range, getRoot, open, value, tracked, setDraft } = input;
  const visit = useRef(createFocusVisit());
  const isInside = (node: EventTarget | null): boolean => node instanceof Node && getRoot()?.contains(node) === true;
  return {
    onFocus: (event) => {
      visit.current.enter(event, isInside, () => input.onFocus?.(event));
      // The closing popup takes the focus away, and React tells nothing about it.
      if (!isInside(event.target)) visit.current.returns = true;
    },
    onBlur: (event) => {
      // The popup is open, or it has just closed and its focused day was removed.
      if (open || (event.relatedTarget === null && !isInside(event.target))) {
        visit.current.returns = true;
        return;
      }
      visit.current.leave(event.nativeEvent, isInside, () => {
        tracked.touch();
        if (range && value !== null) setDraft(createRangeDraft(value));
        input.onBlur?.(event);
      });
    },
    press: getPressProps(getRoot, (root) => Array.from(root.querySelectorAll<HTMLElement>('[role="spinbutton"]'))),
    onClosed: () => {
      const root = getRoot();
      if (root) visit.current.settle(root, isInside);
    },
  };
}
