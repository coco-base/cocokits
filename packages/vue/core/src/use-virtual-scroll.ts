import { computed, effect, onBeforeUnmount, onMounted, onUpdated, shallowRef, stop, watch, type ShallowRef } from 'vue';
import {
  createVirtualScroll,
  cutVirtualWindow,
  resolveVirtualWindow,
  type VirtualScroll,
  type VirtualScrollAlign,
  type VirtualScrollOptions,
  type VirtualWindow,
} from '@cocokits/cdk/virtual-scroll';

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never;

/**
 * The options of {@link useVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, because the
 * composable returns the window. Give `itemSize`, or `estimatedItemSize` with `getRenderedItems`, never both.
 *
 * @remarks
 * Every function is read from the options at each use. To change one or to add one later, write it as a getter
 * (`get onEndReached() { … }`) or pass a `reactive` object. `itemSize`, a number in `estimatedItemSize`, `overscan`
 * and `initialViewportSize` are read once. To change one of them, give the component of the list a new `key`.
 */
export type UseVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link useVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them. It never holds an index that the list no longer has. */
  readonly renderedWindow: Readonly<ShallowRef<VirtualWindow>>;
  /**
   * Scrolls the scroll element so that the item shows, and computes the new window at once. While the element
   * has no box, it waits until the list shows. It does nothing before the component is mounted and after unmount.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes. @defaultValue 'auto'
   */
  readonly scrollToIndex: (index: number, align?: VirtualScrollAlign) => void;
}

/**
 * Renders only the visible part of a long list. Render the items of `renderedWindow.indexes`, and write its
 * `spaceBefore` and `spaceAfter` around them. Without that space the box cannot scroll through the whole list.
 *
 * @remarks
 * Write the space as the block padding of the items element, or as spacer rows in a table. Give each item
 * `aria-posinset` and `aria-setsize`, and return the active or focused item in `getKeptIndexes`, so that it stays
 * rendered.
 *
 * The first window is the one at scroll offset 0 with `initialViewportSize`, so the server and the first client render
 * agree. The list is measured and corrected after each render of the component, before the browser paints. The same
 * happens when the count, the key of the last item or the kept indexes change. So `getCount`, `getKey` and
 * `getKeptIndexes` must read reactive data.
 *
 * Use one virtual list per scroll element, because two would correct the same offset.
 *
 * With `getKey`, the first visible item keeps its place when items are added above it. A list that fits its box has
 * nothing to keep and stays at its top when it gets longer. In a chat with few messages, go to the last message when
 * older ones load: call `scrollToIndex(messages.length - 1, 'end')` after `await nextTick()`.
 *
 * While the scroll element has no box (`display: none`), nothing is measured and the place is kept. A test without a
 * layout, such as jsdom, sees the same: the window of `initialViewportSize`. Give the element a `clientHeight` in such
 * a test to scroll it.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window, and the scroll action.
 * @example
 * <script setup lang="ts">
 * import { useTemplateRef } from 'vue';
 * import { useVirtualScroll } from '@cocokits/vue-core';
 *
 * const props = defineProps<{ messages: readonly string[] }>();
 * const box = useTemplateRef('box');
 * const items = useTemplateRef('items');
 * const { renderedWindow } = useVirtualScroll({
 *   getScrollElement: () => box.value,
 *   getItemsElement: () => items.value,
 *   getCount: () => props.messages.length,
 *   itemSize: 32,
 *   initialViewportSize: 240,
 * });
 * </script>
 *
 * <template>
 *   <div ref="box" role="region" aria-label="Messages" tabindex="0" style="height: 240px; overflow: auto">
 *     <ul
 *       ref="items"
 *       :style="{
 *         margin: 0,
 *         paddingBlockStart: `${renderedWindow.spaceBefore}px`,
 *         paddingBlockEnd: `${renderedWindow.spaceAfter}px`,
 *       }"
 *     >
 *       <li
 *         v-for="index in renderedWindow.indexes"
 *         :key="index"
 *         :aria-posinset="index + 1"
 *         :aria-setsize="messages.length"
 *         style="height: 32px"
 *       >
 *         {{ messages[index] }}
 *       </li>
 *     </ul>
 *   </div>
 * </template>
 */
export function useVirtualScroll(options: UseVirtualScrollOptions): VirtualScrollBinding {
  const lastWindow = shallowRef<VirtualWindow>(
    resolveVirtualWindow({
      count: options.getCount(),
      getItemSize: (index) => {
        const estimate = options.estimatedItemSize;
        return options.itemSize ?? (typeof estimate === 'function' ? estimate(index) : (estimate ?? 0));
      },
      scrollOffset: 0,
      viewportSize: options.initialViewportSize ?? 0,
      overscan: options.overscan ?? 3,
      getKeptIndexes: (range) => options.getKeptIndexes?.(range) ?? [],
    }),
  );
  // The last window is older than the data of a render until the update after it.
  const renderedWindow = computed(() => cutVirtualWindow(lastWindow.value, options.getCount()));
  let instance: VirtualScroll | null = null;
  const update = (): void => {
    instance?.update();
  };

  onMounted(() => {
    const onWindowChange = (next: VirtualWindow): void => {
      lastWindow.value = next;
    };
    // Inherits the options and copies none, so that a getter or a reactive object can change one later.
    instance = createVirtualScroll(
      Object.create(options, { onWindowChange: { value: onWindowChange } }) as VirtualScrollOptions,
    );
    lastWindow.value = instance.renderedWindow();
    const lastKey = (): string | number | undefined => {
      const count = options.getCount();
      return count > 0 ? options.getKey?.(count - 1) : undefined;
    };
    // As text, because the getter gives a new array each time.
    const keptIndexes = () => options.getKeptIndexes?.(lastWindow.value.range).join();
    // A template that reads only the visible items does not render again when the list gets longer.
    watch([() => options.getCount(), lastKey, keptIndexes], update, { flush: 'post' });
  });
  onUpdated(update);
  onBeforeUnmount(() => {
    instance?.destroy();
    instance = null;
  });

  return {
    renderedWindow,
    scrollToIndex: (index, align) => {
      // In an effect of its own, so that a `watchEffect` that calls this does not run again when the count changes.
      stop(effect(() => instance?.scrollToIndex(index, align)));
    },
  };
}
