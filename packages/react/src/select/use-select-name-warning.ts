'use client';

import { useEffect, type RefObject } from 'react';
import { hasAccessibleName } from '@cocokits/utils';
import { isDevelopment } from '../internal/dev';

/**
 * Warns in development about a Select that has no accessible name, after the Label's `for` has committed.
 *
 * @param triggerRef - The trigger.
 * @param inField - Whether the Select is in a FormField.
 */
export function useSelectNameWarning(triggerRef: RefObject<HTMLElement | null>, inField: boolean): void {
  useEffect(() => {
    if (!isDevelopment()) return undefined;
    const frame = requestAnimationFrame(() => {
      if (triggerRef.current && !hasAccessibleName(triggerRef.current)) {
        console.warn(
          `CocoKits: a Select ${inField ? 'in a FormField ' : ''}has no accessible name. Add a Label with text to its FormField, or an aria-label, or an aria-labelledby that points to an element with text, to the Select.Trigger.`,
        );
      }
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [triggerRef, inField]);
}
