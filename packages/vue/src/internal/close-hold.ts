import { nextTick } from 'vue';
import type { SelectEvent } from '@cocokits/machines/select';

/** What {@link createCloseHold} returns. */
export interface CloseHold {
  /** Whether the event is a dismissal that belongs to the close that is told. */
  readonly skips: (event: SelectEvent) => boolean;
  /** Tells a close, with the value before it. */
  readonly run: (tell: () => void) => void;
}

/**
 * Holds back the dismissals that come while a close is told. A handler of the app that hears it can move the focus out
 * of the Select, and a Tab does so before the render. That belongs to the same close, which is told once. A bound
 * `open` still holds `true` until the render, so the hold ends there.
 *
 * @internal
 */
export function createCloseHold(): CloseHold {
  let holding = false;
  return {
    skips: (event) => holding && event.type === 'LIST.DISMISS',
    run: (tell) => {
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
