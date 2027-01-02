/** What a test hears of the exit animations of {@link stubExit}. */
export interface ExitStub {
  /** How often the exit of a closed element was waited for. */
  readonly count: () => number;
}

/**
 * Gives every closed element an exit animation. jsdom has none. Call {@link removeExit} after the test.
 *
 * @param end - When the animations end. When not set, each one ends after 20 ms.
 * @returns How often an exit was waited for.
 */
export function stubExit(end?: Promise<void>): ExitStub {
  let exits = 0;
  Element.prototype.getAnimations = function (this: Element) {
    if (this.getAttribute('data-state') !== 'closed') return [];
    exits += 1;
    const finished = end ?? new Promise((resolve) => setTimeout(resolve, 20));
    const effect = { getComputedTiming: () => ({ endTime: 20 }) };
    return [{ animationName: 'exit', playState: 'running', effect, finished } as unknown as Animation];
  };
  return { count: () => exits };
}

/** Removes what {@link stubExit} added. */
export function removeExit(): void {
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
}
