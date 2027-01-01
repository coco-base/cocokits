'use client';

import { useRef } from 'react';
import { uncancelable, type CancelableChangeDetails, type PlainDetails } from './cancelable-change-details';
import { useControllableState } from './use-controllable-state';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** What {@link useLockClose} needs. */
export interface LockCloseOptions {
  /** The open state, before the lock hides it. */
  readonly open: boolean;
  /** The overlay cannot be open now. */
  readonly locked: boolean;
  /**
   * Whether the overlay is locked in the document already at mount. A control hears of its `fieldset` only after the
   * first render.
   */
  readonly isLockedAtMount?: (() => boolean) | undefined;
  /** Closes and reports it. */
  readonly close: () => void;
  /** Closes without a report, also an `open` that the parent passes. */
  readonly closeQuietly: () => void;
}

/**
 * Closes an overlay that is locked while its state is open. It reports this once: when the lock comes, or when the
 * parent opens the overlay during the lock. A lock that is there at mount closes without a report. The state is closed
 * then, so nothing opens by itself when the lock ends.
 *
 * Call it after the effects that keep the latest state for the handlers.
 *
 * @param options - The state, the lock and how to close.
 */
export function useLockClose({ open, locked, isLockedAtMount, close, closeQuietly }: LockCloseOptions): void {
  // StrictMode runs the effect of the first render twice: without a change the second run does nothing.
  const seen = useRef<{ readonly open: boolean; readonly locked: boolean } | null>(null);
  useIsomorphicLayoutEffect(() => {
    const last = seen.current;
    seen.current = { open, locked };
    if (last === null) {
      if (open && (locked || isLockedAtMount?.() === true)) closeQuietly();
    } else if (open && locked && !(last.open && last.locked)) close();
  });
}

/** The open props of an overlay root. */
interface OpenProps<D> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean, details: D) => void) | undefined;
}

/** What {@link useLockableOpen} needs besides the open props. */
export interface LockableOpenOptions extends Pick<LockCloseOptions, 'locked' | 'isLockedAtMount'> {
  /** The name of the component, for the development warning. */
  readonly name: string;
}

/** Sets the open state; `false` when `onOpenChange` canceled the change. */
export type SetLockableOpen<D> = (open: boolean, details: PlainDetails<D>) => boolean;

/**
 * The open state of an overlay that a lock closes. It never shows while locked. The close by a lock has the reason
 * `disabled` and no event, and `cancel()` has no effect on it, see {@link useLockClose}.
 *
 * @typeParam D - The details `onOpenChange` receives.
 * @param props - The open props.
 * @param options - The name and the lock.
 * @returns The open state and its setter.
 */
export function useLockableOpen<D extends CancelableChangeDetails<string>>(
  { open: openProp, defaultOpen = false, onOpenChange }: OpenProps<D>,
  { name, locked, isLockedAtMount }: LockableOpenOptions,
): readonly [open: boolean, setOpen: SetLockableOpen<D>] {
  const [open, setOpen, setOpenQuietly] = useControllableState<boolean, D>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: (next, details) => {
      onOpenChange?.(next, details.reason === 'disabled' ? uncancelable(details) : details);
    },
    name: `${name} open`,
    cancelable: true,
  });
  useLockClose({
    open,
    locked,
    isLockedAtMount,
    close: () => {
      setOpen(false, { reason: 'disabled', event: null } as unknown as PlainDetails<D>);
    },
    closeQuietly: () => {
      setOpenQuietly(false, true);
    },
  });
  // Masked, so an `open` of the parent shows nothing, not even in the first render.
  return [open && !locked, setOpen];
}
