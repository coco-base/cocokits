import {
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  computed,
  DestroyRef,
  inject,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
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
 * The options of {@link injectVirtualScroll}: those of `createVirtualScroll` without `onWindowChange`, because the
 * function returns the window. Give `itemSize`, or `estimatedItemSize` with `getRenderedItems`, never both.
 *
 * @remarks
 * Every function is read from the options at each use, and it can read inputs and other signals. To change one or to
 * add one later, write it as a getter of the options (`get onEndReached() { … }`). In such a getter, `this` is not the
 * component.
 *
 * `itemSize`, a number in `estimatedItemSize`, `overscan` and `initialViewportSize` are read once. To change one of
 * them, create the component of the list again (`@for (size of [itemSize()]; track size)` around it).
 */
export type InjectVirtualScrollOptions = DistributiveOmit<VirtualScrollOptions, 'onWindowChange'>;

/** What {@link injectVirtualScroll} returns. */
export interface VirtualScrollBinding {
  /** The items to render now and the space around them. It never holds an index that the list no longer has. */
  readonly renderedWindow: Signal<VirtualWindow>;
  /**
   * Scrolls the scroll element so that the item shows, and computes the new window at once. While the element
   * has no box, it waits until the list shows. It does nothing before the first render in the browser and after the
   * component is destroyed.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes. @defaultValue 'auto'
   */
  scrollToIndex(index: number, align?: VirtualScrollAlign): void;
}

/**
 * Renders only the visible part of a long list. Render the items of `renderedWindow().indexes`, and write its
 * `spaceBefore` and `spaceAfter` around them. Without that space the box cannot scroll through the whole list.
 *
 * @remarks
 * Call it in an injection context. `getCount` can read a required input, because it is not called before the first read
 * of `renderedWindow` or the first render.
 *
 * Write the space as the block padding of the items element, or as spacer rows in a table. Give each item
 * `aria-posinset` and `aria-setsize`, and return the active or focused item in `getKeptIndexes`, so that it stays
 * rendered.
 *
 * The first window is the one at scroll offset 0 with `initialViewportSize`, so the server and the first client render
 * agree. The list is measured and corrected after every render of the application, before the browser paints. That
 * includes a render in which only another component changed. The same happens when the count, the key of the last
 * item or the kept indexes change. So `getCount`, `getKey` and `getKeptIndexes` must read signals.
 *
 * Use one virtual list per scroll element, because two would correct the same offset.
 *
 * With `getKey`, the first visible item keeps its place when items are added above it. A list that fits its box has
 * nothing to keep and stays at its top when it gets longer. In a chat with few messages, go to the last message when
 * older ones load: call `list.scrollToIndex(messages().length - 1, 'end')` in `afterNextRender`.
 *
 * While the scroll element has no box (`display: none`), nothing is measured and the place is kept. A test without a
 * layout, such as jsdom, sees the same: the window of `initialViewportSize`. Give the element a `clientHeight` in such
 * a test to scroll it.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The rendered window as a signal, and the scroll action.
 * @example
 * @Component({
 *   selector: 'app-messages',
 *   template: `
 *     <div #box role="region" aria-label="Messages" tabindex="0" style="height: 240px; overflow: auto">
 *       <ul
 *         #items
 *         style="margin: 0"
 *         [style.padding-block-start.px]="list.renderedWindow().spaceBefore"
 *         [style.padding-block-end.px]="list.renderedWindow().spaceAfter"
 *       >
 *         @for (index of list.renderedWindow().indexes; track index) {
 *           <li [attr.aria-posinset]="index + 1" [attr.aria-setsize]="messages().length" style="height: 32px">
 *             {{ messages()[index] }}
 *           </li>
 *         }
 *       </ul>
 *     </div>
 *   `,
 * })
 * export class Messages {
 *   readonly messages = input.required<readonly string[]>();
 *   private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
 *   private readonly items = viewChild.required<ElementRef<HTMLElement>>('items');
 *   protected readonly list = injectVirtualScroll({
 *     getScrollElement: () => this.box().nativeElement,
 *     getItemsElement: () => this.items().nativeElement,
 *     getCount: () => this.messages().length,
 *     itemSize: 32,
 *     initialViewportSize: 240,
 *   });
 * }
 */
export function injectVirtualScroll(options: InjectVirtualScrollOptions): VirtualScrollBinding {
  // Computed at the first read, because the inputs have no value yet when this function runs.
  const firstWindow = computed(() =>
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
  const lastWindow = signal<VirtualWindow | undefined>(undefined);
  // The last window is older than the data of a render until the update after it.
  const renderedWindow = computed(() => cutVirtualWindow(lastWindow() ?? firstWindow(), options.getCount()));
  let instance: VirtualScroll | undefined;

  afterNextRender(() => {
    const onWindowChange = (next: VirtualWindow): void => {
      lastWindow.set(next);
    };
    // Inherits the options and copies none, so that a getter can change one later.
    instance = createVirtualScroll(
      Object.create(options, { onWindowChange: { value: onWindowChange } }) as VirtualScrollOptions,
    );
    lastWindow.set(instance.renderedWindow());
  });
  afterEveryRender(() => {
    instance?.update();
  });
  // A template that reads only the visible items does not render again when the last item or a kept index is another
  // one. This effect only reads: a change of what it reads makes Angular run the hook above.
  afterRenderEffect(() => {
    const count = options.getCount();
    if (count > 0) options.getKey?.(count - 1);
    options.getKeptIndexes?.(renderedWindow().range);
  });

  inject(DestroyRef).onDestroy(() => {
    instance?.destroy();
    instance = undefined;
  });

  return {
    renderedWindow,
    scrollToIndex: (index, align) => {
      // An `effect` that calls this must not run again when the count changes.
      untracked(() => instance?.scrollToIndex(index, align));
    },
  };
}
