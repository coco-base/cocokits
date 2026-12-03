'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** What {@link useStartOver} returns. */
export interface StartOver<T> {
  /** Counts the starts over; a radio or checkbox of the group clears its own submit when it changes. */
  readonly epoch: number;
  /** Call before every write the group makes itself (a user change, a form reset): it does not start over. */
  readonly own: (next: T) => void;
}

const NONE = Symbol('none');

/**
 * A group has no `submitted` prop, so a Reset button of the author (`type="button"`) cannot say "not submitted"
 * to it, as it does to a single control. The group starts over when its value changes by anything but its own
 * write: the owner set the value from outside.
 *
 * @param value - The value of the group.
 * @param same - Whether two values are the same list or the same text.
 * @param onStartOver - Clears the facts of the group that came from the user: touched and submitted.
 * @returns The `epoch` and `own`.
 */
export function useStartOver<T>(value: T, same: (a: T, b: T) => boolean, onStartOver: () => void): StartOver<T> {
  const [epoch, setEpoch] = useState(0);
  const previous = useRef(value);
  const proposed = useRef<T | typeof NONE>(NONE);
  const latest = useRef({ same, onStartOver });
  useEffect(() => {
    latest.current = { same, onStartOver };
  });
  // After the value changed: the write of the group is applied by then. A refused write leaves it until the next.
  useEffect(() => {
    const written = proposed.current;
    proposed.current = NONE;
    const before = previous.current;
    previous.current = value;
    if (latest.current.same(before, value)) return;
    if (written !== NONE && latest.current.same(written, value)) return;
    latest.current.onStartOver();
    setEpoch((count) => count + 1);
  }, [value]);
  const own = useCallback((next: T): void => {
    proposed.current = next;
  }, []);
  return { epoch, own };
}

/**
 * Clears the submit that a radio or checkbox holds when its group starts over, so the next submit counts again.
 *
 * @param epoch - The `epoch` of the group; `undefined` outside a group.
 * @param clear - Clears the submit fact of the control.
 */
export function useClearOnStartOver(epoch: number | undefined, clear: () => void): void {
  const seen = useRef(epoch);
  useEffect(() => {
    if (seen.current === epoch) return;
    seen.current = epoch;
    clear();
  }, [epoch, clear]);
}
