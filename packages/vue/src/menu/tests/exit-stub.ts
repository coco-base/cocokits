/** Counts how often the exit of a closed element was waited for. */
let exits = 0;

/** How often the exit of a closed element was waited for since {@link stubExit}. */
export const exitCount = (): number => exits;

/**
 * Every closed element plays an exit animation of 10 ms, or until `end` is done. Call {@link removeExit} after the test.
 *
 * @param end - Ends every exit animation.
 */
export function stubExit(end?: Promise<void>): void {
  exits = 0;
  Element.prototype.getAnimations = function (this: Element) {
    if (this.getAttribute('data-state') !== 'closed') return [];
    exits += 1;
    const finished = end ?? new Promise((resolve) => setTimeout(resolve, 10));
    const effect = { getComputedTiming: () => ({ endTime: 10 }) };
    return [{ animationName: 'exit', playState: 'running', effect, finished } as unknown as Animation];
  };
}

/** Takes the exit animations of {@link stubExit} away. jsdom has no `getAnimations`. */
export function removeExit(): void {
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
}
