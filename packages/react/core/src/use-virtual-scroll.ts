'use client';

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState, type RefObject } from 'react';
import {
  createVirtualScroll,
  cutVirtualWindow,
  resolveVirtualWindow,
  type VirtualRange,
  type VirtualScroll,
  type VirtualScrollAlign,
  type VirtualScrollOptions,
  type VirtualWindow,
} from '@cocokits/cdk/virtual-scroll';

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never;

/**
 * The options of {@link useVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, because the hook
 * returns the window. Give `itemSize`, or `estimatedItemSize` with `getRenderedItems`, never both.
 *
 * @remarks
 * Every function is read at each use, so an inline function sees the data of the last render, and an optional one can
 * come later. `itemSize`, a number in `estimatedItemSize`, `overscan` and `initialViewportSize` are read once. To
 * change one of them, give the component of the list a new `key`.
 */
export type UseVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link useVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them. It never holds an index that the list no longer has. */
  readonly renderedWindow: VirtualWindow;
  /**
   * Scrolls the scroll element so that the item shows, and computes the new window at once. While the element
   * has no box, it waits until the list shows. It does nothing before the first effects of the component ran and after
   * unmount.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes. @defaultValue 'auto'
   */
  readonly scrollToIndex: (index: number, align?: VirtualScrollAlign) => void;
}

/** Starts the cdk module. It reads every function through the ref, so a later render can change or add one. */
function start(latest: RefObject<UseVirtualScrollOptions>, onWindowChange: (next: VirtualWindow) => void) {
  const { itemSize, overscan, initialViewportSize } = latest.current;
  const base = {
    getScrollElement: () => latest.current.getScrollElement(),
    getItemsElement: () => latest.current.getItemsElement?.() ?? null,
    getCount: () => latest.current.getCount(),
    getKey: (index: number) => latest.current.getKey?.(index) ?? index,
    getKeptIndexes: (range: VirtualRange) => latest.current.getKeptIndexes?.(range) ?? [],
    overscan,
    initialViewportSize,
    onWindowChange,
    onEndReached: () => latest.current.onEndReached?.(),
  };
  if (itemSize !== undefined) return createVirtualScroll({ ...base, itemSize });
  return createVirtualScroll({
    ...base,
    get estimatedItemSize() {
      return latest.current.estimatedItemSize ?? 0;
    },
    getRenderedItems: () => latest.current.getRenderedItems?.() ?? [],
  });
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
 * agree. After each render the list is measured and corrected, normally before the browser paints. `getCount` also
 * runs during the render, so it must read props or state and not a ref. A new count always comes with a render.
 *
 * Use one virtual list per scroll element, because two would correct the same offset.
 *
 * With `getKey`, the first visible item keeps its place when items are added above it. A list that fits its box has
 * nothing to keep and stays at its top when it gets longer. In a chat with few messages, go to the last message when
 * older ones load: call `scrollToIndex(messages.length - 1, 'end')` in a `useEffect` after that render.
 *
 * While the scroll element has no box (`display: none`), nothing is measured and the place is kept. A test without a
 * layout, such as jsdom, sees the same: the window of `initialViewportSize`. Give the element a `clientHeight` in such
 * a test to scroll it.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window, and the scroll action.
 * @example
 * function Messages({ messages }: { messages: readonly string[] }) {
 *   const box = useRef<HTMLDivElement>(null);
 *   const items = useRef<HTMLUListElement>(null);
 *   const { renderedWindow } = useVirtualScroll({
 *     getScrollElement: () => box.current,
 *     getItemsElement: () => items.current,
 *     getCount: () => messages.length,
 *     itemSize: 32,
 *     initialViewportSize: 240,
 *   });
 *   const { indexes, spaceBefore, spaceAfter } = renderedWindow;
 *   return (
 *     <div ref={box} role="region" aria-label="Messages" tabIndex={0} style={{ height: 240, overflow: 'auto' }}>
 *       <ul ref={items} style={{ margin: 0, paddingBlockStart: spaceBefore, paddingBlockEnd: spaceAfter }}>
 *         {indexes.map((index) => (
 *           <li key={index} aria-posinset={index + 1} aria-setsize={messages.length} style={{ height: 32 }}>
 *             {messages[index]}
 *           </li>
 *         ))}
 *       </ul>
 *     </div>
 *   );
 * }
 */
export function useVirtualScroll(options: UseVirtualScrollOptions): VirtualScrollBinding {
  const [lastWindow, setLastWindow] = useState<VirtualWindow>(() => {
    const estimate = options.estimatedItemSize;
    return resolveVirtualWindow({
      count: options.getCount(),
      getItemSize: (index) => options.itemSize ?? (typeof estimate === 'function' ? estimate(index) : (estimate ?? 0)),
      scrollOffset: 0,
      viewportSize: options.initialViewportSize ?? 0,
      overscan: options.overscan ?? 3,
      getKeptIndexes: options.getKeptIndexes,
    });
  });
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  const instance = useRef<VirtualScroll | null>(null);
  const latest = useRef(options);
  const waiting = useRef(false);

  useLayoutEffect(() => {
    latest.current = options;
  });

  // Before the paint. When an element is missing, the effects below update the list instead: React sets the refs of a
  // parent component only after the layout effects of its children. An update without the element would take the list
  // off its box. A state change here makes React run those effects, and the render after them, before the paint.
  useLayoutEffect(() => {
    const { getScrollElement, getItemsElement } = latest.current;
    if (instance.current && getScrollElement() && getItemsElement?.() !== null) {
      waiting.current = false;
      instance.current.update();
    } else if (!waiting.current) {
      waiting.current = true;
      renderAgain();
    }
  });

  // Not a layout effect: the old list must leave a shared box before a list with a new `key` takes it.
  useEffect(() => {
    const virtualScroll = start(latest, setLastWindow);
    instance.current = virtualScroll;
    setLastWindow(virtualScroll.renderedWindow());
    return () => {
      virtualScroll.destroy();
      instance.current = null;
    };
  }, []);

  useEffect(() => {
    if (waiting.current) instance.current?.update();
  });

  const scrollToIndex = useCallback((index: number, align?: VirtualScrollAlign) => {
    instance.current?.scrollToIndex(index, align);
  }, []);
  // The state is older than the data of this render until the update after it.
  return { renderedWindow: cutVirtualWindow(lastWindow, options.getCount()), scrollToIndex };
}
