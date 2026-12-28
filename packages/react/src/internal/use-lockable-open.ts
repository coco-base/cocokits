'use client';

import { useRef } from 'react';
import type { PlainDetails } from './cancelable-change-details';
import { useControllableState } from './use-controllable-state';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** The open props of an overlay root. */
interface OpenProps<D> {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((open: boolean, details: D) => void) | undefined;
}

/** What {@link useLockableOpen} needs besides the open props. */
export interface LockableOpenOptions {
  /** The name of the component, for the development warning. */
  readonly name: string;
  /** The overlay cannot open now: its control is disabled or read-only. */
  readonly locked: boolean;
  /** Whether the details of `onOpenChange` have `cancel()`. */
  readonly cancelable?: boolean | undefined;
}

/** Sets the open state; `false` when `onOpenChange` canceled the change. */
export type SetLockableOpen<D> = (open: boolean, details: PlainDetails<D>) => boolean;

/**
 * The open state of an overlay that a lock closes, controlled or not. It never shows while locked, and a lock closes
 * it without a report, because no user caused it. After the lock only a controlled `open` that is still `true` shows
 * it again.
 *
 * @typeParam D - The details `onOpenChange` receives.
 * @param props - The open props.
 * @param options - The name and the lock.
 * @returns The open state, its setter, and a quiet setter that changes an uncontrolled state without a report.
 */
export function useLockableOpen<D>(
  props: OpenProps<D>,
  { name, locked, cancelable }: LockableOpenOptions,
): readonly [open: boolean, setOpen: SetLockableOpen<D>, setOpenQuiet: (open: boolean) => void] {
  const [open, setOpen, setOpenQuiet] = useControllableState<boolean, D>({
    value: props.open,
    defaultValue: props.defaultOpen ?? false,
    onChange: props.onOpenChange,
    name: `${name} open`,
    cancelable,
  });
  const openNow = useRef(open);
  useIsomorphicLayoutEffect(() => {
    openNow.current = open;
  });
  useIsomorphicLayoutEffect(() => {
    if (locked && openNow.current) setOpenQuiet(false);
  }, [locked, setOpenQuiet]);
  // Masked, so a controlled `open` or a `defaultOpen` shows nothing, not even in the first render.
  return [open && !locked, setOpen, setOpenQuiet];
}
