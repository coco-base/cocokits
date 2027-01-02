'use client';

import { useRef, type RefObject } from 'react';
import {
  forcedClose,
  uncancelable,
  type CancelableChangeDetails,
  type PlainDetails,
} from './cancelable-change-details';
import { useControllableState } from './use-controllable-state';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** An open state that a lock can close. */
export interface LockableState {
  /** The open state, before the lock hides it. */
  readonly open: boolean;
  /** The `open` that the parent passes; `undefined` when it passes none. */
  readonly givenOpen?: boolean | undefined;
  /** Whether the parent has heard of the current lock. The state sets it with each report of a close by the lock. */
  readonly toldRef: RefObject<boolean>;
  /** Closes as the lock does, and reports it. It does nothing when the overlay is closed. */
  readonly closeByLock: () => void;
  /** Closes without a report, also an `open` that the parent passes. */
  readonly closeQuietly: () => void;
  /** Reports a close by the lock, and changes no state. Without it nothing is reported at the end of a lock. */
  readonly reportClosed?: (() => void) | undefined;
}

/** The lock that {@link useLockClose} watches. */
export interface LockFacts {
  /** The overlay cannot be open, as far as this render knows. */
  readonly locked: boolean;
  /**
   * Whether the overlay is locked now, read in a layout effect. A control hears one render late that its `fieldset`, or
   * a part inside it, starts or ends a lock. Without it, `locked` counts.
   */
  readonly isLockedNow?: (() => boolean) | undefined;
}

/**
 * Closes an overlay that is locked while its state is open. The state is closed then, so nothing opens by itself when
 * the lock ends. A lock that is there at mount closes without a report.
 *
 * Each lock reports once: when it closes the overlay, or when the parent opens the overlay during the lock. Later
 * openings in the same lock are refused without a report, because a parent that opens again after each report would
 * loop. When the parent still passes such an `open` at the end of the lock, the close is reported then. An opening that
 * comes in one render with the end of the lock is not refused.
 *
 * Call it after the effects that keep the latest state for the handlers.
 *
 * @param state - The open state and how to close it.
 * @param lock - The lock.
 */
export function useLockClose(state: LockableState, { locked, isLockedNow = () => locked }: LockFacts): void {
  const { open, givenOpen, toldRef, closeByLock, closeQuietly, reportClosed } = state;
  // One object per render. StrictMode runs the effect of the first render twice, and the second run does nothing.
  const facts = { open, locked };
  const seen = useRef<typeof facts | null>(null);
  const hasUntold = useRef(false);
  const refuse = (): void => {
    if (toldRef.current) {
      hasUntold.current = true;
      closeQuietly();
    } else closeByLock();
  };
  const endLock = (wasLocked: boolean): void => {
    const isLate = hasUntold.current && !open && givenOpen === true;
    hasUntold.current = false;
    // A blur can report the close before the lock is known here, so a closed overlay without a lock forgets nothing.
    if (wasLocked || open) toldRef.current = false;
    if (isLate) reportClosed?.();
  };
  useIsomorphicLayoutEffect(() => {
    const last = seen.current;
    if (last === facts) return;
    seen.current = facts;
    if (last === null) {
      if (open && (locked || isLockedNow())) closeQuietly();
    } else if (!locked) endLock(last.locked);
    // A lock that has ended already refuses nothing: the next render knows of its end.
    else if (open && (!last.locked || isLockedNow())) refuse();
  });
}

/** The open props of an overlay root. */
interface OpenProps<D> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean, details: D) => void) | undefined;
}

/** What {@link useLockableOpen} needs besides the open props. */
export interface LockableOpenOptions extends LockFacts {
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
  { name, locked, isLockedNow }: LockableOpenOptions,
): readonly [open: boolean, setOpen: SetLockableOpen<D>] {
  const toldRef = useRef(false);
  const [open, setOpen, setOpenQuietly] = useControllableState<boolean, D>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: (next, details) => {
      const isByLock = details.reason === 'disabled';
      if (isByLock) toldRef.current = true;
      onOpenChange?.(next, isByLock ? uncancelable(details) : details);
    },
    name: `${name} open`,
    cancelable: true,
  });
  useLockClose(
    {
      open,
      givenOpen: openProp,
      toldRef,
      closeByLock: () => {
        setOpen(false, { reason: 'disabled', event: null } as unknown as PlainDetails<D>);
      },
      closeQuietly: () => {
        setOpenQuietly(false, true);
      },
      reportClosed: () => {
        onOpenChange?.(false, forcedClose('disabled') as unknown as D);
      },
    },
    { locked, isLockedNow },
  );
  // Masked, so an `open` of the parent shows nothing, not even in the first render.
  return [open && !locked, setOpen];
}
