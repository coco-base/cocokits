'use client';

import { useState, type FocusEvent, type RefObject } from 'react';
import { createRangeDraft, type DatePickerValue } from '@cocokits/machines/date-picker';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useSegmentBlurRule, hasFocusedSegment, useLostFocus, type FocusVisitRef } from '../internal/use-segment-focus';
import { getPressProps, type PressProps } from '../internal/use-segment-press';

/** The facts the picker tracks itself, and how to change them. */
export interface DatePickerTrackedFacts {
  /** Focus left the picker. */
  readonly touched: boolean;
  /** The user changed the value. */
  readonly dirty: boolean;
  /** The browser blocked a submit because a hidden input was invalid. */
  readonly blocked: boolean;
  /** The user left the picker. */
  readonly touch: () => void;
  /** The user changed the value. */
  readonly markDirty: () => void;
  /** The browser blocked a submit. */
  readonly block: () => void;
  /** The value is another one: a blocked submit no longer counts. */
  readonly unblock: () => void;
  /** A reset: nothing is touched, dirty or blocked. */
  readonly clear: () => void;
}

/**
 * The touched, dirty and blocked-submit facts of a picker.
 *
 * @returns The facts and their setters.
 */
export function useDatePickerTrackedFacts(): DatePickerTrackedFacts {
  const [facts, setFacts] = useState({ touched: false, dirty: false, blocked: false });
  return {
    ...facts,
    touch: () => {
      setFacts((current) => ({ ...current, touched: true }));
    },
    markDirty: () => {
      setFacts((current) => ({ ...current, dirty: true }));
    },
    block: () => {
      setFacts((current) => ({ ...current, blocked: true }));
    },
    unblock: () => {
      setFacts((current) => (current.blocked ? { ...current, blocked: false } : current));
    },
    clear: () => {
      setFacts({ touched: false, dirty: false, blocked: false });
    },
  };
}

/** What {@link useDatePickerFocused} needs. */
export interface DatePickerFocusedInput {
  /** The counter of the focus visits. */
  readonly visit: FocusVisitRef;
  /** The FormField context, or `null` outside a field. A disabled field disables the picker. */
  readonly field: FormFieldContextValue | null;
  /** The picker is disabled by its own prop or a `fieldset`. */
  readonly selfDisabled: boolean;
  /** Names the segments the picker shows: another text may mean that the focused one is gone. */
  readonly layout: string;
}

/**
 * Whether the focus is in a segment of the picker. A disabled picker never shows it. The fact goes when the focused
 * segment is removed, also when the browser tells nothing about it, and comes back with the next focus. That is no end
 * of a visit.
 *
 * @param rootRef - The root element.
 * @param input - What can take the focus away.
 * @returns The fact, and the setter for the focus and blur handlers of the segments.
 */
export function useDatePickerFocused(
  rootRef: RefObject<HTMLElement | null>,
  { visit, field, selfDisabled, layout }: DatePickerFocusedInput,
): readonly [focused: boolean, setFocused: (focused: boolean) => void] {
  const [focused, setFocused] = useFocusedFact(
    field,
    selfDisabled,
    rootRef,
    useSegmentBlurRule(visit, rootRef, hasFocusedSegment),
  );
  useLostFocus(
    rootRef,
    { focused, layout },
    (node) => node instanceof Node && rootRef.current?.contains(node) === true,
    () => {
      setFocused(false);
    },
  );
  return [focused, setFocused];
}

/** What {@link useDatePickerEvents} needs. */
export interface DatePickerEventsInput {
  /** The counter of the focus visits. */
  readonly visit: FocusVisitRef;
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
  const { visit, range, getRoot, open, value, tracked, setDraft } = input;
  const isInside = (node: EventTarget | null): boolean => node instanceof Node && getRoot()?.contains(node) === true;
  /** Whether the event comes from a closed popup whose visit has ended: its exit animation can keep the focused day. */
  const isAfterVisit = (event: FocusEvent<HTMLElement>): boolean =>
    !open && !visit.current.returns && !isInside(event.target);
  return {
    onFocus: (event) => {
      if (isAfterVisit(event)) return;
      visit.current.enter(event, isInside, () => input.onFocus?.(event));
      // The closing popup takes the focus away, and React tells nothing about it.
      if (!isInside(event.target)) visit.current.returns = true;
    },
    onBlur: (event) => {
      if (isAfterVisit(event)) return;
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
