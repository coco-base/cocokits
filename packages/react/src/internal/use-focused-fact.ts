'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type RefObject } from 'react';
import { isFocused, scheduleFocus } from '@cocokits/cdk/focus';
import type { FormFieldContextValue } from './form-field-context';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** The native `focusout` events that need no repeat: React heard them, or they are repeated already. */
const settledBlurs = new WeakSet<Event>();

/**
 * Tells {@link useMissedBlur} that React heard a blur. Put these props on the element that has the blur handler of
 * the control. The capture phase runs before the native listener of the hook.
 */
export const heardBlurProps = {
  onBlurCapture: (event: ReactFocusEvent): void => {
    settledBlurs.add(event.nativeEvent);
  },
};

/**
 * How a control made of segments treats a blur that React missed. A segment is no form control, so `:disabled` tells
 * nothing about it: the control looks after the commit whether the focus is gone.
 */
export interface MissedBlurRule {
  /** Runs at once, during the commit. */
  readonly onMissed: () => void;
  /** Runs after the commit. Returns whether the focus is gone, so the blur must be repeated. */
  readonly isLost: (target: Element) => boolean;
  /** Whether the element shows the focus now. */
  readonly hasFocus: (element: HTMLElement) => boolean;
}

/** Whether the element has or holds the focus. */
export const hasFocusWithin = (element: HTMLElement): boolean => element.matches(':focus-within');

/**
 * The active element inside the control, when it has a visit that the listener did not hear: `autoFocus` gives the focus
 * before the listener is there. In a window without the focus the active element has no visit. Nor has the element whose
 * blur was heard last, until its next focus event: a window that is back can render before that event.
 */
function findVisited(element: HTMLElement, left: Element | null): Element | null {
  const active = (element.getRootNode() as Document | ShadowRoot).activeElement ?? null;
  return active !== left && element.contains(active) && element.ownerDocument.hasFocus() ? active : null;
}

/**
 * Repeats a blur that React missed, so every blur handler, the author's too, runs once. The element with the blur
 * handler also needs {@link heardBlurProps}. There are three cases:
 *
 * - The commit repeat. Chromium fires the blur during the commit that disables, where React ignores events: with a
 *   `fieldset` for every control, with their own `disabled` for a Radio group, a Toggle group and a Date field. The
 *   hook fires it again after the commit.
 * - The commit removes the focused element, such as the remove button of a chip. Firefox and WebKit fire nothing for a
 *   removed element, and React does not hear the blur of Chromium. The element with the hook fires the blur.
 * - The commit disables the focused element and also moves it, such as a sorted row. Firefox and WebKit then fire
 *   nothing, and React does not hear the blur of Chromium when a `fieldset` disables.
 *
 * The last two are found by a look two frames later: an element that is still in the document may get its blur from the
 * browser until then. A new visit that starts earlier ends the lost one first.
 *
 * @param elementRef - The element that has or holds the focus.
 * @param onSettled - Called after the commit, when the blur was repeated or is no blur.
 * @param rule - What a missed blur is. When not set, it is the blur of a disabled form control.
 * @param endsWithElement - A focused element that a commit removes ends the visit, unless the focus moves on.
 */
export function useMissedBlur(
  elementRef: RefObject<HTMLElement | null>,
  onSettled?: () => void,
  rule?: MissedBlurRule,
  endsWithElement = false,
): void {
  // The element whose blur is still to come, and whether it was disabled since its focus.
  const held = useRef<Element | null>(null);
  const isHeldLocked = useRef(false);
  // The element whose blur was heard last. When the window loses the focus, it stays the active element.
  const left = useRef<Element | null>(null);
  const cancelCheck = useRef<(() => void) | undefined>(undefined);
  useEffect(
    () => () => {
      cancelCheck.current?.();
      cancelCheck.current = undefined;
    },
    [],
  );
  // A passive effect: the cleanup of a layout effect would take the listener away during the commit that disables.
  useEffect(() => {
    const element = elementRef.current;
    if (element === null) return undefined;
    const hold = (target: Element | null): void => {
      held.current = target;
      isHeldLocked.current = false;
    };
    const send = (target: Element, init: FocusEventInit): void => {
      const event = new FocusEvent('focusout', init);
      settledBlurs.add(event);
      // A removed element reaches no handler.
      (target.isConnected ? target : element).dispatchEvent(event);
    };
    // Sending makes every hook around the target let go of it, so the blur comes once.
    const endLockedVisit = (): void => {
      if (held.current !== null && isHeldLocked.current) send(held.current, { bubbles: true, composed: true });
    };
    const onFocusIn = (event: FocusEvent): void => {
      endLockedVisit();
      left.current = null;
      hold(event.target as Element);
    };
    const onFocusOut = (event: FocusEvent): void => {
      const target = event.target as Element;
      if (settledBlurs.has(event)) {
        left.current = target;
        hold(null);
        return;
      }
      if (rule === undefined && !target.matches(':disabled')) return;
      hold(null);
      rule?.onMissed();
      queueMicrotask(() => {
        const isLost = rule?.isLost(target) ?? true;
        // The hooks of a group and of a control in it both see the event: the first one repeats it for all.
        if (isLost && !settledBlurs.has(event)) {
          settledBlurs.add(event);
          send(target, event);
        }
        if (isFocused(target)) hold(target);
        onSettled?.();
      });
    };
    element.addEventListener('focusin', onFocusIn, true);
    element.addEventListener('focusout', onFocusOut, true);

    if (held.current === null) hold(findVisited(element, left.current));
    const target = held.current;
    if (target !== null) {
      if (target.matches(':disabled') || (endsWithElement && !target.isConnected)) isHeldLocked.current = true;
      else if (isFocused(target)) isHeldLocked.current = false;
      else if (!target.isConnected && !isHeldLocked.current) hold(null);
    }
    if (isHeldLocked.current && cancelCheck.current === undefined) {
      // The browser takes the focus at the end of the next frame.
      const doc = element.ownerDocument;
      cancelCheck.current = scheduleFocus(doc, () => {
        cancelCheck.current = scheduleFocus(doc, () => {
          cancelCheck.current = undefined;
          if (held.current !== null && !isFocused(held.current)) endLockedVisit();
        });
      });
    }
    return () => {
      element.removeEventListener('focusin', onFocusIn, true);
      element.removeEventListener('focusout', onFocusOut, true);
    };
  });
}

/**
 * Whether the focus is in a control, as its focus and blur handlers report it. A disabled control never has the
 * focus. A blur that React missed is repeated, see {@link useMissedBlur}.
 *
 * @param field - The FormField context, or `null` outside a field. A disabled field disables the control.
 * @param selfDisabled - Whether the control is disabled by its own prop or a `fieldset`.
 * @param elementRef - The element that has or holds the focus.
 * @param rule - What a missed blur is, for a control made of segments.
 * @param endsWithElement - A focused element that a commit removes also ends the visit of an enabled control, when the
 *   focus does not move on. A disabled control always does this.
 * @returns The fact, and the setter for the focus and blur handlers. A blur leaves the fact when the focus is back.
 */
export function useFocusedFact(
  field: FormFieldContextValue | null,
  selfDisabled: boolean,
  elementRef: RefObject<HTMLElement | null>,
  rule?: MissedBlurRule,
  endsWithElement = false,
): readonly [focused: boolean, setFocused: (focused: boolean) => void] {
  const disabled = selfDisabled || field?.own.disabled === true;
  const hasFocus = rule?.hasFocus ?? hasFocusWithin;
  const [reported, setReported] = useState(false);
  // Enabled again: the missed blur is made up for, unless the control was disabled too briefly to lose the focus.
  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (disabled || element === null) return;
    const holdsFocus = hasFocusWithin(element);
    setReported((current) => current && holdsFocus);
  }, [disabled, elementRef]);
  useMissedBlur(
    elementRef,
    () => {
      // The focus may be back already, when the control was enabled again at once.
      setReported(elementRef.current !== null && hasFocus(elementRef.current));
    },
    rule,
    endsWithElement || (disabled && rule === undefined),
  );
  const setFocused = useCallback(
    (next: boolean): void => {
      const element = elementRef.current;
      // A blur handler of the app runs first: it can enable the control and focus it again. In a window that loses the
      // focus the element only stays the active one.
      const isBack = element !== null && element.ownerDocument.hasFocus() && hasFocus(element);
      setReported(next || isBack);
    },
    [elementRef, hasFocus],
  );
  return [reported && !disabled, setFocused];
}
