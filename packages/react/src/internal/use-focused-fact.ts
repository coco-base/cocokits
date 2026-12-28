'use client';

import { useEffect, useState, type FocusEvent as ReactFocusEvent, type RefObject } from 'react';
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
 * Repeats a blur that React missed: when a commit disables the focused element, Chromium fires the blur during that
 * commit, where React ignores events. The hook fires it again after the commit, so every blur handler, the author's
 * too, runs once. The element with the blur handler also needs {@link heardBlurProps}.
 *
 * @param elementRef - The element that has or holds the focus.
 * @param onSettled - Called after the commit, when the blur was repeated or is no blur.
 * @param rule - What a missed blur is. When not set, it is the blur of a disabled form control.
 */
export function useMissedBlur(
  elementRef: RefObject<HTMLElement | null>,
  onSettled?: () => void,
  rule?: MissedBlurRule,
): void {
  // A passive effect: the cleanup of a layout effect would take the listener away during the commit that disables.
  useEffect(() => {
    const element = elementRef.current;
    const onFocusOut = (event: FocusEvent): void => {
      const target = event.target as Element;
      if (settledBlurs.has(event) || (rule === undefined && !target.matches(':disabled'))) return;
      rule?.onMissed();
      queueMicrotask(() => {
        const isLost = rule?.isLost(target) ?? true;
        const repeated = new FocusEvent('focusout', event);
        // The hooks of a group and of a control in it both see the event: the first one repeats it for all.
        if (isLost && !settledBlurs.has(event)) {
          settledBlurs.add(event).add(repeated);
          target.dispatchEvent(repeated);
        }
        onSettled?.();
      });
    };
    element?.addEventListener('focusout', onFocusOut, true);
    return () => {
      element?.removeEventListener('focusout', onFocusOut, true);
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
 * @returns The fact, and the setter for the focus and blur handlers.
 */
export function useFocusedFact(
  field: FormFieldContextValue | null,
  selfDisabled: boolean,
  elementRef: RefObject<HTMLElement | null>,
  rule?: MissedBlurRule,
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
  );
  return [reported && !disabled, setReported];
}
