'use client';

import { useState, type RefObject } from 'react';
import type { FormFieldContextValue } from './form-field-context';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/**
 * Whether the focus is in a control, as its focus and blur handlers report it. A disabled control never has the
 * focus. This can not be left to the blur handler: when a commit disables the focused element, Chromium may fire the
 * blur during that commit, where React ignores events.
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
  return [reported && !disabled, setReported];
}
