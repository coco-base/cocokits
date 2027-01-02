import { afterNextRender, afterRenderEffect, effect, untracked, type Signal } from '@angular/core';
import { isDisabledByFieldset } from '@cocokits/cdk/form-control';

/** What {@link closeOnLock} needs. @internal */
export interface LockCloseOptions {
  /** The open state, which a lock does not change by itself. */
  readonly open: Signal<boolean>;
  /** The `open` that the parent passes. When not set, only methods and the user open the overlay. */
  readonly givenOpen?: Signal<boolean> | undefined;
  /** Whether the overlay cannot be open now: the control is disabled or read-only, or there is nothing to show. */
  readonly locked: Signal<boolean>;
  /** The element that a `fieldset` disables. The document knows that before the control does. */
  readonly trigger?: (() => Element | null | undefined) | undefined;
  /** Whether the control has heard that a `fieldset` disables it. Give it with `givenOpen`. */
  readonly fieldsetDisabled?: Signal<boolean> | undefined;
  /** Sets the open state to closed, and reports `false` when `isReported` is `true`, also for a closed overlay. */
  readonly close: (isReported: boolean) => void;
}

/** What {@link closeOnLock} returns. @internal */
export interface LockClose {
  /**
   * Call it before each other close that is reported. A lock can take the focus before the control follows it, and the
   * blur closes the overlay then. That report counts as the one of the lock.
   */
  readonly beforeClose: () => void;
  /**
   * Whether an opening is refused now. Ask it in each method that opens the overlay: a `fieldset` can be disabled before
   * the control follows it, and a parent that opens again when it hears the close would loop.
   */
  readonly refusesOpen: () => boolean;
}

/**
 * Closes an overlay that is locked while its state is open. The state is closed then, so nothing opens by itself when
 * the lock ends. A lock that is there in the first render closes without a report.
 *
 * Each lock reports once: when it closes the overlay, or when the parent opens the overlay during the lock. Later
 * openings in the same lock are refused without a report, because a parent that opens again after each report would
 * loop. When the parent still passes such an `open` at the end of the lock, the close is reported then.
 *
 * An `open` that the parent passes in one render with the end of the lock is not refused. A method is refused until the
 * control has heard of the end. For a `fieldset` that is in the next microtask.
 *
 * Call it in an injection context, before the effects that follow the open state.
 *
 * @param o - The state, the lock and how to close.
 * @returns What the overlay tells the lock.
 * @internal
 */
export function closeOnLock(o: LockCloseOptions): LockClose {
  let hasRendered = false;
  let wasLocked = false;
  // Whether the parent has heard of the current lock, and whether the lock refused an opening after that.
  let isTold = false;
  let hasUntold = false;

  const isDisabledInDocument = (): boolean => o.trigger?.()?.matches(':disabled') === true;
  /** A `fieldset` disables the trigger. Its own `disabled` does not count: after a lock it stays until the next render. */
  const isInDisabledFieldset = (): boolean => {
    const trigger = o.trigger?.();
    return !!trigger && isDisabledByFieldset(trigger);
  };
  /** The `fieldset` is enabled again and the control has not heard of it. It does in the next microtask. */
  const isFieldsetEnding = (): boolean => o.fieldsetDisabled?.() === true && !!o.trigger?.() && !isInDisabledFieldset();

  const refuse = (): void => {
    const isReported = hasRendered && !isTold;
    hasUntold = isTold;
    isTold = hasRendered;
    o.close(isReported);
  };
  const endLock = (): void => {
    // Without a lock that was known, only an opening ends one: the blur of a coming lock can have closed the overlay.
    if (!wasLocked && (!o.open() || isDisabledInDocument())) return;
    const isLate = hasUntold && !o.open() && o.givenOpen?.() === true;
    wasLocked = isTold = hasUntold = false;
    if (isLate) o.close(true);
  };

  // Runs before the control renders, so a locked overlay never shows.
  effect(() => {
    const [isOpen, isLocked, isEnding] = [o.open(), o.locked(), isFieldsetEnding()];
    untracked(() => {
      if (!isLocked) {
        endLock();
        return;
      }
      wasLocked = true;
      if (isOpen && !isEnding) refuse();
    });
  });
  afterRenderEffect({
    earlyRead: () => {
      if (o.open() && isDisabledInDocument() && !isFieldsetEnding()) untracked(refuse);
    },
  });
  afterNextRender(() => {
    hasRendered = true;
  });
  return {
    beforeClose: () => {
      if (untracked(o.locked) || untracked(isDisabledInDocument)) isTold = true;
    },
    refusesOpen: () => o.locked() || untracked(isInDisabledFieldset),
  };
}
