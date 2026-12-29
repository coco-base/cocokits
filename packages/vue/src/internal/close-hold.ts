import { nextTick } from 'vue';

/** What {@link createCloseHold} returns. */
export interface CloseHold {
  /** Whether the event is a dismissal that belongs to the close that is told. */
  readonly skips: (event: { readonly type: string }) => boolean;
  /** Tells a change. `closes` is whether it closes the list. */
  readonly run: (closes: boolean, tell: () => void) => void;
}

/**
 * Holds back the dismissals that come while a close is told. A handler of the app that hears it can move the focus out
 * of the control, and a Tab does so before the render. That belongs to the same close, which is told once. A bound
 * `open` still holds `true` until the render, so the hold ends there.
 *
 * @internal
 */
export function createCloseHold(): CloseHold {
  let holding = false;
  return {
    skips: (event) => holding && event.type === 'LIST.DISMISS',
    run: (closes, tell) => {
      if (!closes) {
        tell();
        return;
      }
      holding = true;
      try {
        tell();
      } finally {
        void nextTick(() => {
          holding = false;
        });
      }
    },
  };
}
