import { afterNextRender, effect, linkedSignal, untracked, type Signal } from '@angular/core';

/** The open state of a Tooltip. @internal */
export interface TooltipOpenState {
  readonly isOpen: Signal<boolean>;
  /** Changes the state and reports it. */
  readonly set: (open: boolean) => void;
}

/**
 * The open state of a Tooltip: the `open` input, the changes by the user, and the close by a lock. That close reports
 * `false` once. Only a lock that is there in the first render closes without a report. The state is closed then, so the tooltip does not show
 * by itself when the lock ends. Call it in an injection context.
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
  let hasRendered = false;
  afterNextRender(() => {
    hasRendered = true;
  });
  effect(() => {
    if (!locked()) return;
    const wasOpen = isOpen();
    untracked(() => {
      cancel();
      if (!wasOpen) return;
      isOpen.set(false);
      if (hasRendered) report(false);
    });
  });
  return {
    isOpen: isOpen.asReadonly(),
    set: (next) => {
      isOpen.set(next);
      report(next);
    },
  };
}
