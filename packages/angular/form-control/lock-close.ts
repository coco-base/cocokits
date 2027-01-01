import { afterNextRender, afterRenderEffect, effect, untracked, type Signal } from '@angular/core';

/** What {@link closeOnLock} needs. */
export interface LockCloseOptions {
  /** The open state, which a lock does not change by itself. */
  readonly open: Signal<boolean>;
  /** Whether the overlay cannot be open now: the control is disabled or read-only, or there is nothing to show. */
  readonly locked: Signal<boolean>;
  /** The element that a `fieldset` disables. The document knows that before the control does. */
  readonly trigger: () => Element | null | undefined;
  /** Sets the open state to closed, and reports it when `isReported` is `true`. */
  readonly close: (isReported: boolean) => void;
}

/**
 * Closes an overlay that is locked while its state is open. It reports this once: when the lock comes, or when the
 * parent opens the overlay during the lock. A lock that is there in the first render closes without a report. The state
 * is closed then, so nothing opens by itself when the lock ends.
 *
 * Call it in an injection context, before the effects that follow the open state.
 *
 * @param o - The state, the lock and how to close.
 * @internal
 */
export function closeOnLock(o: LockCloseOptions): void {
  let hasRendered = false;
  const close = (): void => {
    untracked(() => {
      o.close(hasRendered);
    });
  };
  // Runs before the control renders, so a locked overlay never shows.
  effect(() => {
    if (o.open() && o.locked()) close();
  });
  afterRenderEffect({
    earlyRead: () => {
      if (o.open() && o.trigger()?.matches(':disabled')) close();
    },
  });
  afterNextRender(() => {
    hasRendered = true;
  });
}
