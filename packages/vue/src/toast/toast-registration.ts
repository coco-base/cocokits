import { onBeforeUnmount, onMounted, onUpdated, type ShallowRef } from 'vue';

/**
 * Counts a part in its root while the part renders: a Title or Description adds one to the counter of the root, so
 * the root is labelled by it. The count follows each render and is taken back on unmount. Call it in `setup`.
 *
 * @internal
 * @param counter - The counter of the root.
 * @param isRendered - Whether the part renders an element now.
 */
export function useRenderedCount(counter: ShallowRef<number>, isRendered: () => boolean): void {
  let counted = false;
  const sync = (): void => {
    const now = isRendered();
    if (now === counted) return;
    counted = now;
    counter.value += now ? 1 : -1;
  };
  onMounted(sync);
  onUpdated(sync);
  onBeforeUnmount(() => {
    if (counted) counter.value -= 1;
    counted = false;
  });
}
