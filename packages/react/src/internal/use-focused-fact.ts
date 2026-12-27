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
 * Repeats a blur that React missed: when a commit disables the focused element, Chromium fires the blur during that
 * commit, where React ignores events. The hook fires it again after the commit, so every blur handler, the author's
 * too, runs once. The element with the blur handler also needs {@link heardBlurProps}.
 *
 * @param elementRef - The element that has or holds the focus.
 * @param onRepeated - Called after the blur was repeated.
 */
export function useMissedBlur(elementRef: RefObject<HTMLElement | null>, onRepeated?: () => void): void {
  // A passive effect: the cleanup of a layout effect would take the listener away during the commit that disables.
  useEffect(() => {
    const element = elementRef.current;
    const onFocusOut = (event: FocusEvent): void => {
      const target = event.target as Element;
      if (settledBlurs.has(event) || !target.matches(':disabled')) return;
      queueMicrotask(() => {
        // The hooks of a group and of a control in it both see the event: the first one repeats it for all.
        if (!settledBlurs.has(event)) {
          const repeated = new FocusEvent('focusout', event);
          settledBlurs.add(event).add(repeated);
          target.dispatchEvent(repeated);
        }
        onRepeated?.();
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
 * @returns The fact, and the setter for the focus and blur handlers.
 */
export function useFocusedFact(
  field: FormFieldContextValue | null,
  selfDisabled: boolean,
  elementRef: RefObject<HTMLElement | null>,
): readonly [focused: boolean, setFocused: (focused: boolean) => void] {
  const disabled = selfDisabled || field?.own.disabled === true;
  const [reported, setReported] = useState(false);
  // Enabled again: the missed blur is made up for, unless the control was disabled too briefly to lose the focus.
  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (disabled || element === null) return;
    const holdsFocus = element.matches(':focus-within');
    setReported((current) => current && holdsFocus);
  }, [disabled, elementRef]);
  useMissedBlur(elementRef, () => {
    // The focus may be back already, when the control was enabled again at once.
    setReported(elementRef.current?.matches(':focus-within') === true);
  });
  return [reported && !disabled, setReported];
}
