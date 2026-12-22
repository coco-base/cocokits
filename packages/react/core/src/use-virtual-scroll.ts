'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  createVirtualScroll,
  resolveVirtualWindow,
  type VirtualRange,
  type VirtualScroll,
  type VirtualScrollAlign,
  type VirtualScrollOptions,
  type VirtualWindow,
} from '@cocokits/cdk/virtual-scroll';

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never;

/**
 * The options of {@link useVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, since the hook
 * returns the window as state. `itemSize` or `estimatedItemSize` (with `getRenderedItems`), never both.
 */
export type UseVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link useVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them; starts as the window at offset 0 of the first render. */
  readonly renderedWindow: VirtualWindow;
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
 * `initialViewportSize`, so the server render and the first client render agree. The cdk instance is created in an
 * effect after mount, updated after every render and destroyed on cleanup, so StrictMode's second effect run gets a
 * fresh one. The getters and callbacks are read through a latest-options ref assigned in a layout effect; the sizes,
 * `overscan` and `initialViewportSize` are read once: to change one, give the list a new `key`.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window, and the scroll action.
 */
export function useVirtualScroll(options: UseVirtualScrollOptions): VirtualScrollBinding {
  const [renderedWindow, setRenderedWindow] = useState<VirtualWindow>(() => {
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
  const instance = useRef<VirtualScroll | null>(null);
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    const first = latest.current;
    const base = {
      getScrollElement: () => latest.current.getScrollElement(),
      getItemsElement: first.getItemsElement && (() => latest.current.getItemsElement?.() ?? null),
      getCount: () => latest.current.getCount(),
      getKey: first.getKey && ((index: number) => latest.current.getKey?.(index) ?? index),
      getKeptIndexes: first.getKeptIndexes && ((range: VirtualRange) => latest.current.getKeptIndexes?.(range) ?? []),
      overscan: first.overscan,
      initialViewportSize: first.initialViewportSize,
      onWindowChange: setRenderedWindow,
      onEndReached: first.onEndReached && (() => latest.current.onEndReached?.()),
    };
    const estimate = first.estimatedItemSize;
    const virtualScroll =
      first.itemSize === undefined
        ? createVirtualScroll({
            ...base,
            estimatedItemSize: typeof estimate === 'function' ? (index: number) => estimate(index) : (estimate ?? 0),
            getRenderedItems: () => latest.current.getRenderedItems?.() ?? [],
          })
        : createVirtualScroll({ ...base, itemSize: first.itemSize });
    instance.current = virtualScroll;
    setRenderedWindow(virtualScroll.renderedWindow());
    return () => {
      virtualScroll.destroy();
      instance.current = null;
    };
  }, []);

  useEffect(() => {
    instance.current?.update();
  });

  const scrollToIndex = useCallback((index: number, align?: VirtualScrollAlign) => {
    instance.current?.scrollToIndex(index, align);
  }, []);
  return { renderedWindow, scrollToIndex };
}
