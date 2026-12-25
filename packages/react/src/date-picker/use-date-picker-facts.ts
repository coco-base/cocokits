'use client';

import { useState, type FocusEvent, type MouseEvent } from 'react';
import { createRangeDraft, datePickerAnatomy, type DatePickerValue } from '@cocokits/machines/date-picker';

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
  /** The popup element, when it is mounted. */
  readonly getContent: () => HTMLElement | null;
  readonly open: boolean;
  readonly disabled: boolean;
  readonly value: DatePickerValue;
  readonly tracked: DatePickerTrackedFacts;
  readonly setDraft: (draft: ReturnType<typeof createRangeDraft>) => void;
  readonly focusFirst: () => void;
  readonly onFocus: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  readonly onBlur: ((event: FocusEvent<HTMLElement>) => void) | undefined;
}

/**
 * The focus and press handlers of the root. Focus moving between the segments, the trigger and the popup is not
 * leaving the picker.
 *
 * @param input - The elements, the state and the author's handlers.
 * @returns The handlers.
 */
export function useDatePickerEvents(input: DatePickerEventsInput): {
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  readonly onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  readonly onClick: (event: MouseEvent<HTMLElement>) => void;
} {
  const { range, getRoot, getContent, open, value, tracked, setDraft, focusFirst } = input;
  // The popup is inside the picker while it is open. Its element is found by its class too: a child that focuses
  // itself when it mounts (the calendar) runs before the ref of the popup is set.
  const inContent = (node: EventTarget | null): boolean =>
    node instanceof Element &&
    (getContent()?.contains(node) === true || (open && node.closest(`.${datePickerAnatomy.classes.content}`) !== null));
  const isInside = (node: EventTarget | null): boolean =>
    (node instanceof Node && getRoot()?.contains(node) === true) || inContent(node);
  // A press on the box: in the root, but not on a segment, a button or the popup.
  const isBoxPress = (target: EventTarget): boolean =>
    target instanceof Element &&
    getRoot()?.contains(target) === true &&
    !inContent(target) &&
    target.closest('button, [role="spinbutton"]') === null;
  return {
    onFocus: (event) => {
      if (!isInside(event.relatedTarget)) input.onFocus?.(event);
    },
    onBlur: (event) => {
      if (isInside(event.relatedTarget)) return;
      // The popup closing removes the focused day; focus then returns to the trigger.
      if (event.relatedTarget === null && inContent(event.target)) return;
      tracked.touch();
      if (range && value !== null) setDraft(createRangeDraft(value));
      input.onBlur?.(event);
    },
    // A press on the box takes no focus off a segment, so it is not leaving the picker.
    onMouseDown: (event) => {
      if (!input.disabled && isBoxPress(event.target)) event.preventDefault();
    },
    onClick: (event) => {
      // A press on the box then focuses the first segment.
      if (isBoxPress(event.target)) focusFirst();
    },
  };
}
