'use client';

import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/**
 * Lets a control show its value again when the app resets its form from code: the `touched` it passes goes from `true`
 * back to `false`. What the user typed may not be in the value, so the value may not change then. Never while the user
 * is in the control.
 *
 * @param touched - The `touched` of the app; `undefined` when it passes none.
 * @param isInside - Whether the user is in the control. It is asked after the commit.
 * @param showValue - Shows the value again. It reports nothing.
 */
export function useTouchedReset(touched: boolean | undefined, isInside: () => boolean, showValue: () => void): void {
  const last = useRef(touched);
  useIsomorphicLayoutEffect(() => {
    const isReset = last.current === true && touched === false;
    last.current = touched;
    if (isReset && !isInside()) showValue();
  });
}
