import { onBeforeUnmount, onMounted, onUpdated, shallowRef, type ShallowRef } from 'vue';
import {
  createVirtualScroll,
  resolveVirtualWindow,
  type VirtualScroll,
  type VirtualScrollAlign,
  type VirtualScrollOptions,
  type VirtualWindow,
} from '@cocokits/cdk/virtual-scroll';

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never;

/**
 * The options of {@link useVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, since the
 * composable returns the window as a ref. `itemSize` or `estimatedItemSize` (with `getRenderedItems`), never both.
 */
export type UseVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link useVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them; starts as the window at offset 0 of the first render. */
  readonly renderedWindow: Readonly<ShallowRef<VirtualWindow>>;
  /**
   * Scrolls the scroll element so the item shows and computes the new window at once; does nothing before mount
   * and after unmount.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes. @defaultValue 'auto'
   */
  readonly scrollToIndex: (index: number, align?: VirtualScrollAlign) => void;
}

/**
 * Binds a long list to the cdk virtual-scroll module. The first window is the one at scroll offset 0 with
 * `initialViewportSize`, so the server render and the first client render agree. The cdk instance is created after
 * mount, updated after every render of the host and destroyed before unmount. The getters are called on every
 * computation, so they see the latest values; the sizes, `overscan` and `initialViewportSize` are read once: to
 * change one, give the list a new `key`.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window, and the scroll action.
 */
export function useVirtualScroll(options: UseVirtualScrollOptions): VirtualScrollBinding {
  const estimate = options.estimatedItemSize;
  const renderedWindow = shallowRef<VirtualWindow>(
    resolveVirtualWindow({
      count: options.getCount(),
      getItemSize: (index) => options.itemSize ?? (typeof estimate === 'function' ? estimate(index) : (estimate ?? 0)),
      scrollOffset: 0,
      viewportSize: options.initialViewportSize ?? 0,
      overscan: options.overscan ?? 3,
      getKeptIndexes: options.getKeptIndexes,
    }),
  );
  let instance: VirtualScroll | null = null;

  onMounted(() => {
    const onWindowChange = (rendered: VirtualWindow): void => {
      renderedWindow.value = rendered;
    };
    instance = createVirtualScroll({ ...options, onWindowChange });
    renderedWindow.value = instance.renderedWindow();
  });
  onUpdated(() => {
    instance?.update();
  });
  onBeforeUnmount(() => {
    instance?.destroy();
    instance = null;
  });

  return {
    renderedWindow,
    scrollToIndex: (index, align) => {
      instance?.scrollToIndex(index, align);
    },
  };
}
