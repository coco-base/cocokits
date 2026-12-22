import { afterEveryRender, afterNextRender, DestroyRef, inject, signal, type Signal } from '@angular/core';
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
 * The options of {@link injectVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, since the
 * binding reports the window as a signal. `itemSize` or `estimatedItemSize` (with `getRenderedItems`), never both.
 */
export type InjectVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link injectVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them; starts as the window at offset 0 of the first render. */
  readonly renderedWindow: Signal<VirtualWindow>;
  /**
   * Scrolls the scroll element so the item shows and computes the new window at once; does nothing before the first
   * render and after destroy.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes. @defaultValue 'auto'
   */
  scrollToIndex(index: number, align?: VirtualScrollAlign): void;
}

/**
 * Binds a long list to the cdk virtual-scroll module. The first window is the one at scroll offset 0 with
 * `initialViewportSize`, so the server render and the first client render agree. The cdk instance is created after
 * the first render in the browser, updated after every render of the host and destroyed with the host. Call it in an
 * injection context. The sizes, `overscan` and `initialViewportSize` are read once: to change one, recreate the
 * list (`@for (size of [itemSize]; track size)` around it).
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window as a signal, and the scroll action.
 */
export function injectVirtualScroll(options: InjectVirtualScrollOptions): VirtualScrollBinding {
  const estimate = options.estimatedItemSize;
  const sizeOf = (index: number): number =>
    options.itemSize ?? (typeof estimate === 'function' ? estimate(index) : (estimate ?? 0));
  const renderedWindow = signal<VirtualWindow>(
    resolveVirtualWindow({
      count: options.getCount(),
      getItemSize: sizeOf,
      scrollOffset: 0,
      viewportSize: options.initialViewportSize ?? 0,
      overscan: options.overscan ?? 3,
      getKeptIndexes: options.getKeptIndexes,
    }),
  );
  let instance: VirtualScroll | undefined;

  afterNextRender(() => {
    instance = createVirtualScroll({
      ...options,
      onWindowChange: (rendered) => {
        renderedWindow.set(rendered);
      },
    });
    renderedWindow.set(instance.renderedWindow());
  });
  afterEveryRender(() => {
    instance?.update();
  });

  inject(DestroyRef).onDestroy(() => {
    instance?.destroy();
    instance = undefined;
  });

  return {
    renderedWindow: renderedWindow.asReadonly(),
    scrollToIndex: (index, align) => {
      instance?.scrollToIndex(index, align);
    },
  };
}
