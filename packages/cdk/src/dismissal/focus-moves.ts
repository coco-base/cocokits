import { isFocused } from '../is-focused';
import { isPassingGuard } from '../passing-guards';
import { shadowRootsAround } from '../shadow-roots';
import type { Layer } from './layer';

/** One focus move and the layers it left. */
interface FocusMove {
  readonly target: Node | null;
  readonly event: FocusEvent;
  readonly layers: readonly Layer[];
  /** Gives the layers their intents. */
  readonly ask: (layers: readonly Layer[]) => void;
}

/**
 * The layers that a guard still has to ask after it sent the focus to `to`. The next place asked the layers around it.
 * Shift+Tab goes to the trigger, which is inside the layer, and leaves the overlay too. Any other place inside a layer
 * did not leave it, such as the button after a trigger in an outer popover. A trigger can pass the focus into its own root.
 */
function leftOverGuard(guard: FocusMove, to: FocusMove): Layer[] {
  const places: (Node | null)[] = [to.target, ...shadowRootsAround(to.target).map((root) => root.host)];
  return guard.layers.filter(
    (layer) => !to.layers.includes(layer) && layer.getInside().some((element) => places.includes(element)),
  );
}

/**
 * @internal Decides which focus moves ask the layers. When the focus moves on before the layers were asked, only the
 * place where it ends counts, so one Tab over a focus guard asks once.
 *
 * @remarks
 * A listener that moves the focus runs inside the event of the first move. The next move is then heard before the first
 * one, or after it, by the order of the listeners. Chromium and WebKit run microtasks between two listeners, Firefox
 * runs them after the last one. So neither the order nor a microtask tells that a move has ended.
 */
export function createFocusMoves(): { hear(move: FocusMove): void; stop(): void } {
  /** The last move heard, unless a late one came after it. */
  let last: FocusMove | null = null;
  /** The guard that has the focus and did not pass it on yet. */
  let guard: FocusMove | null = null;
  let guardWait: ReturnType<typeof setTimeout> | undefined;
  /** What the end of this task asks. A new move replaces it. */
  let waiting: (() => void)[] = [];

  const askLater = (move: FocusMove, layers: readonly Layer[]): void => {
    if (layers.length === 0) return;
    const ask = (): void => {
      if (waiting.includes(ask)) move.ask(layers);
    };
    waiting.push(ask);
    // An element can take the focus as it mounts, before its overlay adds its own layer in the same task. So a layer
    // gets an intent only when the target is still outside it once that task has finished.
    queueMicrotask(ask);
  };

  const dropGuard = (): FocusMove | null => {
    const dropped = guard;
    guard = null;
    clearTimeout(guardWait);
    return dropped;
  };

  return {
    hear(move) {
      const { target, event } = move;
      const passes = isPassingGuard(target);
      const hasFocus = target !== null && isFocused(target as Element);
      if (last && !hasFocus && event.timeStamp <= last.event.timeStamp) {
        // The focus has moved on inside this event, and that move was heard already.
        if (passes) askLater(move, leftOverGuard(move, last));
        return;
      }
      const before = dropGuard();
      waiting = [];
      last = move;
      if (passes && hasFocus) {
        guard = move;
        // The guard passes the focus on in this same event. The time is for one that keeps it.
        guardWait = setTimeout(() => {
          const kept = dropGuard();
          if (kept) kept.ask(kept.layers);
        }, 0);
        return;
      }
      askLater(move, move.layers);
      if (before) askLater(before, leftOverGuard(before, move));
    },
    stop() {
      dropGuard();
      waiting = [];
      last = null;
    },
  };
}
