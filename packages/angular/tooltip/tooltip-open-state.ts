import { effect, linkedSignal, untracked, type Signal } from '@angular/core';
import { closeOnLock } from '@cocokits/angular-core';

/** The open state of a Tooltip. @internal */
export interface TooltipOpenState {
  readonly isOpen: Signal<boolean>;
  /** Changes the state and reports it. */
  readonly set: (open: boolean) => void;
}

/**
 * The open state of a Tooltip: the `open` input, the changes by the user, and the close by a lock, which
 * `closeOnLock` reports. Call it in an injection context.
 *
 * @param open - The input of the author.
 * @param locked - Whether the tooltip cannot show now.
 * @param report - Tells the author the new state.
 * @param cancel - Drops a show or hide that is still waiting.
 * @returns The state.
 * @internal
 */
export function createTooltipOpenState(
  open: Signal<boolean>,
  locked: Signal<boolean>,
  report: (open: boolean) => void,
  cancel: () => void,
): TooltipOpenState {
  const isOpen = linkedSignal(() => open());
  effect(() => {
    if (locked()) untracked(cancel);
  });
  const lock = closeOnLock({
    open: isOpen,
    givenOpen: open,
    locked,
    close: (isReported) => {
      isOpen.set(false);
      if (isReported) report(false);
    },
  });
  return {
    isOpen: isOpen.asReadonly(),
    set: (next) => {
      if (!next) lock.beforeClose();
      isOpen.set(next);
      report(next);
    },
  };
}
