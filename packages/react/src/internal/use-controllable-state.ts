'use client';

import { useCallback, useRef, useState } from 'react';
import { makeCancelable, type PlainDetails } from './cancelable-change-details';
import { isDevelopment } from './dev';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** What {@link useControllableState} needs. */
export interface ControllableStateOptions<T, D> {
  /** The value the parent passes; `undefined` when it passes none. */
  readonly value: T | undefined;
  /** The start value when the parent passes no `value`, read once. */
  readonly defaultValue: T;
  /** Called from the setter when the value changes. The event holds the new value too. */
  readonly onChange: ((value: T, event: D & { readonly value: T }) => void) | undefined;
  /** The prop name used in the development warning. */
  readonly name: string;
  /**
   * Whether two values of the parent are the same, so that the second one is no write. A model with a date compares
   * the time, because a parent often passes a new `Date` on every render.
   *
   * @defaultValue Object.is
   */
  readonly isSameValue?: ((a: Exclude<T, undefined>, b: Exclude<T, undefined>) => boolean) | undefined;
  /**
   * Gives `onChange` details with `cancel()` and `isCanceled`, so `D` must be `CancelableChangeDetails`. A canceled
   * change leaves the state as it was.
   *
   * @defaultValue false
   */
  readonly cancelable?: boolean | undefined;
  /**
   * A CocoKits component around this one keeps the value and passes it as `value`. The hook then keeps no state of its
   * own: it shows `value`, and the setter only reports. A second state would go wrong when the owner changes the value
   * and changes it back before the next render, because `value` stays the same then.
   *
   * @defaultValue false
   */
  readonly owned?: boolean | undefined;
}

/** Whether the parent gave a value; `null` is one. */
function isGiven<V>(value: V): value is Exclude<V, undefined> {
  return value !== undefined;
}

/**
 * Warns in development when a prop switches between controlled and uncontrolled.
 *
 * @param name - The prop name used in the warning.
 * @param controlled - Whether the parent passes the prop now.
 */
export function useModeWarning(name: string, controlled: boolean): void {
  const initiallyControlled = useRef(controlled);
  useIsomorphicLayoutEffect(() => {
    if (isDevelopment() && initiallyControlled.current !== controlled) {
      console.error(
        `CocoKits: ${name} changed from ${initiallyControlled.current ? 'controlled' : 'uncontrolled'} to ${controlled ? 'controlled' : 'uncontrolled'}. Pick one for the lifetime of the component.`,
      );
      initiallyControlled.current = controlled;
    }
  }, [controlled, name]);
}

/**
 * The state of a prop that the parent can pass. The state always holds the shown value. The setter changes it at once
 * and reports through `onChange`, only when the value differs from the current one. A value of the parent replaces the
 * state only when it changed since the last value the parent passed, and it is never reported.
 *
 * The setter is stable. It says whether the change was accepted: `false` only when `onChange` canceled it.
 *
 * @param options - The prop, its default and the change callback.
 * @returns The current value, the setter, and a quiet setter for a change no user made: it does not call `onChange`,
 * and it keeps a shown value that the parent passes, unless it is told to replace that one too.
 */
export function useControllableState<T, D>(
  options: ControllableStateOptions<T, D>,
): readonly [T, (next: T, details: PlainDetails<D>) => boolean, (next: T, replacesGiven?: boolean) => void] {
  const { value: given, onChange, name, cancelable, isSameValue = Object.is, owned = false } = options;
  const isSame = (a: T | undefined, b: T | undefined): boolean =>
    isGiven(a) && isGiven(b) ? isSameValue(a, b) : a === b;

  const controlled = given !== undefined;
  // `null` is a value of the parent too, so it does not give way to the default.
  const [state, setState] = useState<T>(() => (controlled ? given : options.defaultValue));
  const [seen, setSeen] = useState<T | undefined>(() => given);
  let current = state;
  if (!isSame(seen, given)) {
    setSeen(() => given);
    if (controlled) {
      current = given;
      setState(() => given);
    }
  }
  if (owned) current = given as T;
  useModeWarning(name, controlled);

  // Read by the setters, which handlers and listeners created once call.
  const latest = useRef({ current, given, onChange, cancelable, owned });
  useIsomorphicLayoutEffect(() => {
    latest.current = { current, given, onChange, cancelable, owned };
  });

  // Written to the ref too: a second request before the next render compares with this value.
  const apply = useCallback((next: T): void => {
    if (latest.current.owned) return;
    latest.current.current = next;
    setState(() => next);
  }, []);

  const set = useCallback(
    (next: T, details: PlainDetails<D>): boolean => {
      const before = latest.current;
      const old = before.current;
      if (Object.is(next, old)) return true;
      const event = { ...details, value: next };
      if (!before.cancelable) {
        // Before the report, so a value that the parent writes in the handler stays.
        apply(next);
        before.onChange?.(next, event as unknown as D & { readonly value: T });
        return true;
      }
      const request = makeCancelable(event as never) as { readonly isCanceled: boolean };
      before.onChange?.(next, request as unknown as D & { readonly value: T });
      if (request.isCanceled) return false;
      // The parent may have written another value in the handler.
      if (Object.is(latest.current.current, old)) apply(next);
      return true;
    },
    [apply],
  );

  const setQuietly = useCallback(
    (next: T, replacesGiven = false): void => {
      const now = latest.current;
      if (replacesGiven || now.given === undefined || !Object.is(now.given, now.current)) apply(next);
    },
    [apply],
  );

  return [current, set, setQuietly];
}
