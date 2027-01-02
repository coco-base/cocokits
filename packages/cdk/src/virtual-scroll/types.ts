/** A part of the list by index: `start` is included, `end` is excluded. */
export interface VirtualRange {
  readonly start: number;
  readonly end: number;
}

/** What to render now. */
export interface VirtualWindow {
  /** The indexes to render, ascending: the range plus the kept indexes outside it. */
  readonly indexes: readonly number[];
  /** The items that touch the viewport, plus the overscan on each side. */
  readonly range: VirtualRange;
  /** The space, in px, the items element keeps before the first rendered item. */
  readonly spaceBefore: number;
  /** The space, in px, the items element keeps after the last rendered item. */
  readonly spaceAfter: number;
}

/** A rendered item element and the index it shows. */
export interface VirtualItemElement {
  readonly element: HTMLElement | null;
  readonly index: number;
}

/**
 * Where `scrollToIndex` puts the item inside the free area of the scroll element.
 *
 * @remarks
 * The free area is the box without its `scroll-padding-block-start` and `scroll-padding-block-end`. A length and a
 * plain percentage count. A `calc()` value counts as 0.
 *
 * @cckValue auto - Scroll as little as needed, and not at all when the item is fully visible.
 * @cckValue start - The item's top edge at the top of the free area.
 * @cckValue center - The item in the middle of the free area.
 * @cckValue end - The item's bottom edge at the bottom of the free area.
 */
export type VirtualScrollAlign = 'auto' | 'start' | 'center' | 'end';

/**
 * The options both kinds of virtual scroll share. Every function is read at each use and never cached, so an optional
 * one can also come later.
 */
export interface VirtualScrollBaseOptions {
  /** The element that scrolls. */
  readonly getScrollElement: () => HTMLElement | null;
  /**
   * The element that holds the rendered items, between the space before them and the space after them.
   *
   * @remarks
   * The space is its padding ({@link writeVirtualSpace}), and then it has no padding of its own. It can also be
   * elements the list renders around the items, such as a table's spacer rows. Its other children add no block size.
   * They are one level of wrappers around items (option groups) and a loading backdrop that takes no flow space.
   * The module reads only its offset inside the scroll element.
   *
   * @defaultValue The items start at the top of the scroll element's content.
   */
  readonly getItemsElement?: (() => HTMLElement | null) | undefined;
  /** The number of items in the whole list. */
  readonly getCount: () => number;
  /**
   * The key of the item at an index. A key keeps a measured size and the scroll anchor across data changes.
   *
   * @defaultValue The index.
   */
  readonly getKey?: ((index: number) => string | number) | undefined;
  /**
   * Indexes that stay rendered wherever the list is scrolled: the active or the focused item. It gets the range of
   * this computation, before the layout. An index outside `[0, count)` is ignored.
   */
  readonly getKeptIndexes?: ((range: VirtualRange) => readonly number[]) | undefined;
  /**
   * How many items render on each side of the viewport. Read once.
   *
   * @defaultValue 3
   */
  readonly overscan?: number | undefined;
  /**
   * The viewport size, in px, assumed before the scroll element is measured. It counts on the server and while the
   * element has no box (`display: none`, or a test without a layout). Read once.
   *
   * @defaultValue 0
   */
  readonly initialViewportSize?: number | undefined;
  /**
   * Called when `indexes`, `range`, `spaceBefore` or `spaceAfter` change. The first call can come before
   * `createVirtualScroll` returns, when the measured viewport gives another window than `initialViewportSize`.
   */
  readonly onWindowChange: (rendered: VirtualWindow) => void;
  /**
   * Called once when the range reaches the last item; again after the count or the key of the last item changed. Never
   * called while the scroll element has no box, for example in a closed popup that stays mounted.
   */
  readonly onEndReached?: (() => void) | undefined;
}

/** Every item has the same size. Nothing is measured or observed. */
export interface VirtualScrollFixedOptions extends VirtualScrollBaseOptions {
  /** The exact size of every item, in px. Another real size makes the scroll place wrong. Read once. */
  readonly itemSize: number;
  readonly estimatedItemSize?: undefined;
  readonly getRenderedItems?: undefined;
}

/** Items have their own sizes: an item counts as its estimate until it is rendered and measured. */
export interface VirtualScrollMeasuredOptions extends VirtualScrollBaseOptions {
  /**
   * The size of an item not measured yet, in px: one number, or a function of the index. A number is read once; a
   * function is read at each use.
   *
   * @remarks
   * Give an estimate near the real size. A much larger one needs many renders until the box is full, and a framework
   * can stop with an error about too many updates. The same happens when rendered items have a height of 0, so give an
   * item whose content comes later a `min-height`.
   */
  readonly estimatedItemSize: number | ((index: number) => number);
  readonly itemSize?: undefined;
  /** The rendered item elements with their indexes. Each one is measured along the block axis and always observed. */
  readonly getRenderedItems: () => readonly VirtualItemElement[];
}

/** The options of {@link createVirtualScroll}: `itemSize` or `estimatedItemSize`, never both. */
export type VirtualScrollOptions = VirtualScrollFixedOptions | VirtualScrollMeasuredOptions;

/** A running virtual scroll. */
export interface VirtualScroll {
  /** The window of the last computation. */
  renderedWindow(): VirtualWindow;
  /** Reads the getters and measures the rendered items again; call it after the list renders. */
  update(): void;
  /**
   * Scrolls the scroll element (never the page) so the item shows, and computes the new window at once.
   *
   * @remarks
   * While the element has no box, it waits until the list shows. At scale 0 it ends with the CSS animation or
   * transition that opens the list. After an animation by script, call `update()`.
   *
   * @param index - The item, clamped to `[0, count)`.
   * @param align - Where the item goes: `'auto'` scrolls as little as needed and nothing when the item is fully
   * visible. @defaultValue 'auto'
   */
  scrollToIndex(index: number, align?: VirtualScrollAlign): void;
  /** Removes the listeners and observers, restores `overflow-anchor` and ends every pending frame and alignment. */
  destroy(): void;
}

/** The input of {@link resolveVirtualWindow}. */
export interface VirtualWindowInput {
  /** The number of items. */
  readonly count: number;
  /** The size of the item at an index, in px. */
  readonly getItemSize: (index: number) => number;
  /** How far the items are scrolled: the scroll offset minus the offset of the first item. */
  readonly scrollOffset: number;
  /** The size of the viewport, in px. */
  readonly viewportSize: number;
  /** How many items render on each side of the viewport. */
  readonly overscan: number;
  /** Indexes that stay rendered; gets the range of this computation. */
  readonly getKeptIndexes?: ((range: VirtualRange) => readonly number[]) | undefined;
}
