'use client';

import type { RefObject } from 'react';
import { deepActiveElement, focusAfterClose, moveFocusInFrame } from '@cocokits/cdk/focus';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What {@link useSelectLock} reads and calls. */
export interface SelectLockOptions {
  /** The Select is disabled or read-only, by itself or by its field. */
  readonly locked: boolean;
  /** The Select is disabled by its own prop or a `fieldset`. */
  readonly disabled: boolean;
  /** The FormField context, or `null` outside a field. A disabled field disables the Select. */
  readonly field: FormFieldContextValue | null;
  readonly triggerRef: RefObject<HTMLElement | null>;
  readonly contentRef: RefObject<HTMLElement | null>;
  /** Changes the open state without a report. */
  readonly setOpen: (open: boolean) => void;
  readonly setFocused: (focused: boolean) => void;
  readonly setTouched: (touched: boolean) => void;
}

/**
 * Closes the list when the Select is locked. No user caused it, so nobody is told, and the list does not open again by
 * itself when the lock ends.
 *
 * The search holds the focus while the list is open. A read-only Select then gives the focus to its trigger. The
 * trigger of a disabled Select cannot take it, so the visit ends.
 *
 * @param options - The lock, the elements and what to change.
 */
export function useSelectLock(options: SelectLockOptions): void {
  const { locked, disabled, field, triggerRef, contentRef, setOpen, setFocused, setTouched } = options;
  useIsomorphicLayoutEffect(() => {
    if (!locked) return;
    setOpen(false);
    // The list is still in the document in the commit that locks it.
    const content = contentRef.current;
    if (!content?.contains(deepActiveElement(content.ownerDocument))) return;
    if (disabled || field?.own.disabled === true) {
      setFocused(false);
      setTouched(true);
    } else {
      moveFocusInFrame(triggerRef.current, () => {
        focusAfterClose(triggerRef.current, false);
      });
    }
  });
}
