'use client';

import { useCallback, useMemo, useRef, type FocusEvent as ReactFocusEvent, type RefObject } from 'react';
import { deepActiveElement, focusAfterClose, isFocused, moveFocusInFrame, whenFocusLeaves } from '@cocokits/cdk/focus';
import type { SelectEvent } from '@cocokits/machines/select';
import { containsDeep } from '@cocokits/utils';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What {@link useSelectLeave} reads and calls. */
export interface SelectLeaveOptions {
  /** Whether the list is open. */
  readonly isOpen: boolean;
  /** The Select is disabled or read-only, by itself or by its field. */
  readonly locked: boolean;
  /** The Select is disabled by its own prop or a `fieldset`. */
  readonly disabled: boolean;
  /** The FormField context, or `null` outside a field. A disabled field disables the Select. */
  readonly field: FormFieldContextValue | null;
  readonly triggerRef: RefObject<HTMLElement | null>;
  /** The list, portaled out of the Select. It holds the search. */
  readonly contentRef: RefObject<HTMLElement | null>;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  /** Changes the open state without a report. */
  readonly setOpen: (open: boolean) => void;
  readonly setFocused: (focused: boolean) => void;
  readonly setTouched: (touched: boolean) => void;
  /** Sends a machine event. */
  readonly dispatch: (event: SelectEvent) => boolean;
}

/** What {@link useSelectLeave} returns. */
export interface SelectLeave {
  /** Runs the task when the event takes the focus out of the trigger and the list. */
  readonly whenLeft: (event: FocusEvent, task: () => void) => void;
  /** The focus events of the list. */
  readonly onContentFocus: (event: ReactFocusEvent) => void;
  readonly onContentBlur: (event: ReactFocusEvent) => void;
  /**
   * Keeps the focus in the search while the user presses the trigger. WebKit gives it to the page, and the click would
   * find a closed list and open it again.
   */
  readonly onTriggerPress: (event: MouseEvent) => void;
  /** The element of the Select that holds the focus, else the one that gets it back when a press is refused. */
  readonly focusHolder: () => HTMLElement | null;
  /** Waits with the report of a leave while a press outside is being decided: a refused press gives the focus back. */
  readonly holdFocusOut: (held: boolean) => void;
  /** Whether a press outside is being decided. */
  readonly isFocusOutHeld: () => boolean;
}

/** The focused element while it is in the list. */
function focusInList(content: HTMLElement | null): HTMLElement | null {
  const active = content && deepActiveElement(content.ownerDocument);
  return active && containsDeep(content, active) ? (active as HTMLElement) : null;
}

/**
 * Moves a focus in the list to the trigger at once. The browser then moves it on from there: to the next Tab stop, or to
 * what the user pressed.
 *
 * @param trigger - The trigger.
 * @param content - The list.
 */
export function passFocus(trigger: HTMLElement | null, content: HTMLElement | null): void {
  if (focusInList(content)) focusAfterClose(trigger, false);
}

/**
 * Moves the focus to the trigger when the list closes. A handler of the app that has moved it to another element keeps
 * it there.
 *
 * @param trigger - The trigger.
 * @param content - The list.
 * @param byKey - Whether a key closed the list.
 */
export function returnFocus(trigger: HTMLElement | null, content: HTMLElement | null, byKey: boolean): void {
  const active = trigger && deepActiveElement(trigger.ownerDocument);
  if (!active || active === trigger.ownerDocument.body || focusInList(content)) focusAfterClose(trigger, byKey);
}

/**
 * Tells when the focus leaves the Select. The trigger and the list with its search are one place for the focus, so a
 * move between them is no leave.
 *
 * A lock closes the list. No user caused it, so nobody is told, and the list does not open again by itself when the
 * lock ends. A read-only Select gives the focus of its search to the trigger. The trigger of a disabled Select cannot
 * take it, so the visit ends, as it does when the owner closes the list.
 *
 * @param options - The lock, the elements and what to change.
 * @returns The handlers of the list and what its dismiss layer needs.
 */
export function useSelectLeave(options: SelectLeaveOptions): SelectLeave {
  const { isOpen, locked, disabled, field, triggerRef, contentRef, searchRef } = options;
  const { setOpen, setFocused, setTouched, dispatch } = options;
  const held = useRef(false);
  const leftWhileHeld = useRef(false);

  const leave = useCallback(() => {
    setFocused(false);
    setTouched(true);
  }, [setFocused, setTouched]);

  useIsomorphicLayoutEffect(() => {
    if (locked) setOpen(false);
    // The list is still in the document in the commit that closes it.
    const active = isOpen ? null : focusInList(contentRef.current);
    if (!active) return;
    // Its blur ends the visit. A list that opens again during its exit animation gets the focus back.
    if (!locked || disabled || field?.own.disabled === true) active.blur();
    else {
      moveFocusInFrame(triggerRef.current, () => {
        focusAfterClose(triggerRef.current, false);
      });
    }
  });

  return useMemo<SelectLeave>(() => {
    // The search takes the focus in the commit that mounts it, before React sets the ref of the list around it.
    const isInside = (node: EventTarget | null): boolean =>
      node instanceof Node &&
      [triggerRef.current, contentRef.current, searchRef.current].some(
        (part) => part !== null && containsDeep(part, node),
      );
    return {
      whenLeft: (event, task) => {
        whenFocusLeaves(event, isInside, task);
      },
      // React also sends the events of an overlay that a part of the list opened.
      onContentFocus: ({ target }) => {
        if (isInside(target)) setFocused(true);
      },
      onContentBlur: ({ nativeEvent }) => {
        const { target } = nativeEvent;
        // The window lost the focus and the element keeps it: no part of the Select was left.
        if (nativeEvent.relatedTarget === null && target instanceof Element && isFocused(target)) return;
        whenFocusLeaves(nativeEvent, isInside, () => {
          if (held.current) {
            leftWhileHeld.current = true;
            return;
          }
          if (target === searchRef.current) dispatch({ type: 'LIST.DISMISS', reason: 'blur', event: nativeEvent });
          leave();
        });
      },
      onTriggerPress: (event) => {
        if (focusInList(contentRef.current)) event.preventDefault();
      },
      focusHolder: () => {
        const trigger = triggerRef.current;
        const inList = focusInList(contentRef.current);
        if (inList || (trigger && isFocused(trigger))) return inList ?? trigger;
        return searchRef.current ?? trigger;
      },
      holdFocusOut: (next) => {
        held.current = next;
        if (next || !leftWhileHeld.current) return;
        leftWhileHeld.current = false;
        const doc = triggerRef.current?.ownerDocument;
        if (doc && !isInside(deepActiveElement(doc))) leave();
      },
      isFocusOutHeld: () => held.current,
    };
  }, [triggerRef, contentRef, searchRef, setFocused, dispatch, leave]);
}
