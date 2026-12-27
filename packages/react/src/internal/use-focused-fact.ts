'use client';

import { useEffect, useState, type FocusEvent as ReactFocusEvent, type RefObject } from 'react';
import type { FormFieldContextValue } from './form-field-context';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** The native `focusout` events that need no repeat: React heard them, or they are being repeated. */
const settledBlurs = new WeakSet<Event>();

/**
 * Tells {@link useFocusedFact} that React heard a blur. Put these props on the element that has the blur handler of
 * the control. The capture phase runs before the native listener of the hook.
 */
export const heardBlurProps = {
  onBlurCapture: (event: ReactFocusEvent): void => {
    settledBlurs.add(event.nativeEvent);
  },
};

/**
 * Whether the focus is in a control, as its focus and blur handlers report it. A disabled control never has the
 * focus. This can not be left to the blur handler: when a commit disables the `fieldset` around the focused element,
 * Chromium fires the blur during that commit, where React ignores events. The hook repeats such a blur after the
 * commit, so every blur handler, the author's too, runs once.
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
  // A passive effect: the cleanup of a layout effect would take the listener away during the commit that disables.
  useEffect(() => {
    const element = elementRef.current;
    if (element === null) return undefined;
    const onFocusOut = (event: FocusEvent): void => {
      const target = event.target as Element;
      if (settledBlurs.has(event) || !target.matches(':disabled')) return;
      settledBlurs.add(event);
      queueMicrotask(() => {
        const { bubbles, composed, relatedTarget } = event;
        const repeated = new FocusEvent('focusout', { bubbles, composed, relatedTarget });
        settledBlurs.add(repeated);
        target.dispatchEvent(repeated);
        // The focus may be back already, when the control was enabled again at once.
        setReported(element.matches(':focus-within'));
      });
    };
    element.addEventListener('focusout', onFocusOut, true);
    return () => {
      element.removeEventListener('focusout', onFocusOut, true);
    };
  });
  return [reported && !disabled, setReported];
}
