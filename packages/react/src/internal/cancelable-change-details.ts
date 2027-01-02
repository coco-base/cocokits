import type { ReasonChangeEvent } from '@cocokits/shared';

/**
 * What an overlay's `onOpenChange` receives besides the open state: the reason and the event behind the change,
 * and a way to refuse it. Calling `cancel()` keeps the overlay as it was, also when you pass `open`. A dismissal
 * (Escape, an outside press, focus leaving) that is canceled counts as refused.
 *
 * @typeParam Reason - The reasons of this overlay, such as `'trigger'` or `'escape'`.
 */
export interface CancelableChangeDetails<Reason extends string> extends ReasonChangeEvent<Reason> {
  /** Refuses the change. Call it inside `onOpenChange`; it has no effect later. */
  cancel(): void;
  /** Whether `cancel()` was called. */
  readonly isCanceled: boolean;
}

/**
 * The details of a change that cannot be refused, such as a close because the focus left: `cancel()` has no effect.
 *
 * @param details - The cancelable details.
 * @returns The same details, with a `cancel()` that does nothing.
 */
export function uncancelable<D extends CancelableChangeDetails<string>>(details: D): D {
  return { ...details, cancel: () => undefined, isCanceled: false };
}

/**
 * The details of a close that no user made and nobody can refuse, for a report without a change of the state.
 *
 * @param reason - Why the overlay is closed.
 * @returns The details, without an event.
 */
export function forcedClose<Reason extends string>(
  reason: Reason,
): CancelableChangeDetails<Reason> & { readonly value: false } {
  return { reason, event: null, value: false, cancel: () => undefined, isCanceled: false };
}

/** The details a caller passes: the same without the members the state adds. */
export type PlainDetails<D> = D extends object ? Omit<D, 'value' | 'cancel' | 'isCanceled'> : D;

/**
 * Adds `cancel()` and `isCanceled` to the details.
 *
 * @param details - The reason and the event.
 * @returns The cancelable details; `isCanceled` is read live.
 */
export function makeCancelable<Reason extends string>(
  details: ReasonChangeEvent<Reason>,
): CancelableChangeDetails<Reason> {
  let canceled = false;
  return {
    ...details,
    cancel() {
      canceled = true;
    },
    get isCanceled() {
      return canceled;
    },
  };
}
