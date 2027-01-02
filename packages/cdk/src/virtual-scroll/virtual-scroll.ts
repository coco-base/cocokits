import { hasNoBox, maxScrollTop, readScrollPadding, sameWindow } from './geometry';
import type { VirtualScroll, VirtualScrollAlign, VirtualScrollOptions, VirtualWindow } from './types';
import { resolveAgain, resolveVirtualWindow } from './window';

const DEFAULT_OVERSCAN = 3;
/** How often a place is written again while the list renders nothing: a list can update a few times before it renders. */
const MAX_TRIES = 10;

/** The visible item that keeps its place, and its distance from the viewport top. */
interface Anchor {
  readonly key: string | number;
  readonly index: number;
  readonly distance: number;
}

/** A reported window that the list may not have rendered yet. */
interface Reported {
  /** The height of the content right after the report. */
  readonly height: number;
  /** How often the place can still be written while the height stays. */
  tries: number;
}

interface PendingAlign {
  readonly index: number;
  readonly align: VirtualScrollAlign;
}

/**
 * Starts a virtual scroll. It decides which items of a long list exist in the DOM and keeps the scroll position
 * steady when sizes or data change. It also scrolls to an index and reports the end of the list.
 *
 * @remarks
 * It loads nothing. The functions in the options are read at each use and never cached. `itemSize`, a number in
 * `estimatedItemSize`, `overscan` and `initialViewportSize` are read once. A list that changes one of them creates a
 * new instance. The first window is the one {@link resolveVirtualWindow} gives at offset 0 with
 * `initialViewportSize`, so a server render and the first client render agree. Call it after the list is mounted.
 * Call `update()` after every render of the list and `destroy()` when the list goes away. While attached, the module
 * sets `overflow-anchor: none` on the scroll element. An item is measured as its box height, so give items padding
 * or a gap, not a margin. A scale transform on the scroll element does not change the sizes. Use one virtual list per
 * scroll element, because two would correct the same offset.
 *
 * While the scroll element has no box (`display: none` or detached), nothing is measured and the scroll place is kept.
 * The list continues there when it shows again. A test without a layout, such as jsdom, sees the same. The window
 * is the one for `initialViewportSize` at offset 0, it follows the count and the kept indexes, and `onEndReached` is
 * not called. Give the element a `clientHeight` in such a test to scroll it.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The virtual scroll. Call `destroy()` when you are done.
 * @example
 * const box = document.querySelector<HTMLElement>('.box')!;
 * const items = box.querySelector<HTMLElement>('.items')!;
 * const draw = (rendered: VirtualWindow) => {
 *   writeVirtualSpace(items, rendered);
 *   renderRows(rendered.indexes);
 *   // Later, because the first change comes before `scroll` has its value.
 *   queueMicrotask(() => scroll.update());
 * };
 * const scroll = createVirtualScroll({
 *   getScrollElement: () => box,
 *   getItemsElement: () => items,
 *   getCount: () => 10_000,
 *   itemSize: 32,
 *   onWindowChange: draw,
 * });
 * draw(scroll.renderedWindow());
 * // Later, when you are done:
 * scroll.destroy();
 */
export function createVirtualScroll(options: VirtualScrollOptions): VirtualScroll {
  const overscan = options.overscan ?? DEFAULT_OVERSCAN;
  const initialViewportSize = options.initialViewportSize ?? 0;
  const itemSize = options.itemSize;
  const firstEstimate = options.estimatedItemSize;
  const estimateOf = (index: number): number => {
    const estimate = options.estimatedItemSize;
    if (typeof estimate === 'function') return estimate(index);
    return typeof firstEstimate === 'number' ? firstEstimate : 0;
  };
  const getKey = (index: number): string | number => options.getKey?.(index) ?? index;
  const measured = new Map<string | number, number>();
  /** The keys of the items that had a box at the last computation. */
  const rendered = new Set<string | number>();
  const getItemSize = (index: number): number => itemSize ?? measured.get(getKey(index)) ?? estimateOf(index);

  const resolve = (scrollOffset: number, viewportSize: number): VirtualWindow =>
    resolveVirtualWindow({
      count: options.getCount(),
      getItemSize,
      scrollOffset,
      viewportSize,
      overscan,
      getKeptIndexes: (range) => options.getKeptIndexes?.(range) ?? [],
    });

  let current = resolve(0, initialViewportSize);
  let destroyed = false;
  let scrollElement: HTMLElement | null = null;
  let previousOverflowAnchor = '';
  let resizeObserver: ResizeObserver | undefined;
  const observed = new Set<Element>();
  let frame: number | undefined;
  let lastSeenScrollTop: number | undefined;
  let anchor: Anchor | undefined;
  let pending: PendingAlign | undefined;
  /** The content is shorter than the list until the items of the last window render, which clamps the offset. */
  let clamped = false;
  let reported: Reported | undefined;
  /** The scroll element had no box, or there was none, at the last computation. */
  let hidden = false;
  /** The offset of the items element inside the scroll element's content, in px. */
  let itemsOffset = 0;
  let offsetKnown = false;
  /** The scale of a CSS transform on the list: client rects have it, scroll offsets and sizes do not. */
  let scale = 1;
  let reachedCount = -1;
  let reachedKey: string | number | undefined;

  const offsetOf = (index: number): number => {
    let total = 0;
    for (let at = 0; at < index; at += 1) total += getItemSize(at);
    return total;
  };

  /**
   * Reads the scale and the offset of the items element. `offsetHeight` is a whole number, so a difference below 1 px
   * is no scale. The items element is as long as the list, so its scale stays exact far down the list.
   */
  const readGeometry = (element: HTMLElement): void => {
    const items = options.getItemsElement?.();
    const source = items ?? element;
    const rect = source.getBoundingClientRect();
    const height = source.offsetHeight;
    scale = height > 0 && Math.abs(rect.height - height) >= 1 ? rect.height / height : 1;
    if (!items) {
      itemsOffset = 0;
      offsetKnown = false;
    } else if (scale > 0 && !hasNoBox(items, rect.height)) {
      const distance = (rect.top - element.getBoundingClientRect().top) / scale;
      itemsOffset = distance - element.clientTop + element.scrollTop;
      // The anchor was taken without the offset. Kept in place, it would scroll away what is above the items.
      if (!offsetKnown) anchor = undefined;
      offsetKnown = true;
    }
  };

  /**
   * Takes the first visible item that is rendered. Another one can change its size when it renders, and that would move
   * the items below it, which the user sees already. When none is rendered yet, the last anchor stays while it is
   * visible. A fixed size is exact, so there the first visible item counts. A list that fits the viewport has no place
   * to keep: it stays at its top when it gets longer.
   */
  const captureAnchor = (scrollTop: number, viewport: number): void => {
    const count = options.getCount();
    const lastKey = anchor?.key;
    let top = itemsOffset;
    anchor = undefined;
    if (scrollElement && listEnd(scrollElement) <= 0) return;
    for (let index = 0; index < count; index += 1) {
      const bottom = top + getItemSize(index);
      if (bottom > scrollTop || index === count - 1) {
        const key = getKey(index);
        const steady = options.itemSize !== undefined || scrollTop <= 0 || rendered.has(key);
        if (steady || !anchor || key === lastKey) anchor = { key, index, distance: top - scrollTop };
        if (steady || bottom >= scrollTop + viewport) return;
      }
      top = bottom;
    }
  };

  /** Measures the rendered items; gives whether the pending target or an item before it changed size. */
  const measure = (): boolean => {
    let targetChanged = false;
    if (options.itemSize !== undefined) return targetChanged;
    const count = options.getCount();
    const items = options.getRenderedItems();
    const targets = new Set<Element>();
    rendered.clear();
    for (const { element, index } of items) {
      if (!element || index < 0 || index >= count) continue;
      targets.add(element);
      const height = element.getBoundingClientRect().height;
      // No size to read: the item has no box, or an opening animation starts at scale 0.
      if (scale === 0 || hasNoBox(element, height)) continue;
      const size = height / scale;
      const key = getKey(index);
      rendered.add(key);
      if (measured.get(key) === size) continue;
      measured.set(key, size);
      if (pending && index <= pending.index) targetChanged = true;
    }
    syncObserved(targets);
    return targetChanged;
  };

  const syncObserved = (targets: ReadonlySet<Element>): void => {
    if (!resizeObserver) return;
    observed.forEach((element) => {
      if (!targets.has(element)) {
        resizeObserver?.unobserve(element);
        observed.delete(element);
      }
    });
    targets.forEach((element) => {
      if (!observed.has(element)) {
        resizeObserver?.observe(element);
        observed.add(element);
      }
    });
  };

  const onScroll = (): void => {
    if (destroyed || frame !== undefined) return;
    const view = scrollElement?.ownerDocument.defaultView;
    if (!view?.requestAnimationFrame) {
      compute();
      return;
    }
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      compute();
    });
  };

  const onAnimationEnd = (): void => {
    compute();
  };

  /**
   * A transform resizes no box, so nothing tells that a list left scale 0 but the end of its animation. An element
   * around the list can have the animation, so the document listens.
   */
  const awaitScale = (element: HTMLElement, wait: boolean): void => {
    const change = wait ? 'addEventListener' : 'removeEventListener';
    for (const type of ['animationend', 'animationcancel', 'transitionend', 'transitioncancel'])
      element.ownerDocument[change](type, onAnimationEnd, true);
  };

  const attach = (element: HTMLElement | null): void => {
    if (element === scrollElement) return;
    detach();
    if (!element) return;
    scrollElement = element;
    previousOverflowAnchor = element.style.getPropertyValue('overflow-anchor');
    element.style.setProperty('overflow-anchor', 'none');
    element.addEventListener('scroll', onScroll, { passive: true });
    const Observer = element.ownerDocument.defaultView?.ResizeObserver;
    if (Observer) {
      resizeObserver = new Observer(() => {
        compute();
      });
      resizeObserver.observe(element);
    }
  };

  const detach = (): void => {
    const element = scrollElement;
    if (!element) return;
    element.removeEventListener('scroll', onScroll);
    awaitScale(element, false);
    if (previousOverflowAnchor) element.style.setProperty('overflow-anchor', previousOverflowAnchor);
    else element.style.removeProperty('overflow-anchor');
    resizeObserver?.disconnect();
    resizeObserver = undefined;
    observed.clear();
    const view = element.ownerDocument.defaultView;
    if (frame !== undefined) view?.cancelAnimationFrame(frame);
    frame = undefined;
    scrollElement = null;
    lastSeenScrollTop = undefined;
    anchor = undefined;
    pending = undefined;
    clamped = false;
    reported = undefined;
  };

  /** Writes the scroll offset and remembers what the element took, so it is not mistaken for a user scroll. */
  const writeScrollTop = (element: HTMLElement, value: number): void => {
    element.scrollTop = Math.max(0, value);
    lastSeenScrollTop = element.scrollTop;
  };

  /** The scroll offset that puts an item where `align` says. */
  const alignedScrollTop = (element: HTMLElement, target: PendingAlign): number => {
    const count = options.getCount();
    const index = target.index;
    const size = getItemSize(index);
    const top = itemsOffset + offsetOf(index);
    const padding = readScrollPadding(element);
    const viewport = element.clientHeight;
    const scrollTop = element.scrollTop;
    let align = target.align;
    if (align === 'auto') {
      if (top < scrollTop + padding.start) align = 'start';
      else if (top + size > scrollTop + viewport - padding.end) align = 'end';
      else return scrollTop;
    }
    if (align === 'start') return index === 0 ? 0 : top - padding.start;
    if (align === 'end') {
      const value = top + size - (viewport - padding.end);
      return index === count - 1 ? Math.max(value, element.scrollHeight - viewport) : value;
    }
    return top + size / 2 - (padding.start + (viewport - padding.start - padding.end) / 2);
  };

  /**
   * Whether the element did not take an offset because its content is still too short: the items of the last window are
   * not rendered yet. An offset past the end of the list is never taken, so it does not count.
   */
  const isShort = (element: HTMLElement, wanted: number): boolean =>
    wanted - element.scrollTop > 1 && Math.min(wanted, listEnd(element)) - element.scrollTop > 1;

  /** The largest offset once every item and the space are rendered. */
  const listEnd = (element: HTMLElement): number => itemsOffset + offsetOf(options.getCount()) - element.clientHeight;

  /**
   * Applies the pending alignment when asked. It ends once the element took the offset, and with measured sizes once
   * the target is measured and nothing moved. Returns the offset when the content is still too short for it.
   */
  const alignPending = (element: HTMLElement, target: PendingAlign, apply: boolean): number | undefined => {
    if (apply) {
      const wanted = alignedScrollTop(element, target);
      writeScrollTop(element, wanted);
      if (isShort(element, wanted)) return wanted;
    }
    // At scale 0 the offset of the items is not known, so the alignment is applied again at the next scale.
    if (scale > 0 && (itemSize !== undefined || (!apply && measured.has(getKey(target.index))))) pending = undefined;
    return undefined;
  };

  /**
   * Reports the window. A list that writes the space now and renders the items later is too short in between, and
   * the browser clamps the offset at the next layout. Reading it here makes that layout happen, so the clamp is not
   * taken for a user scroll and the anchor is put back once the items render.
   */
  const report = (next: VirtualWindow, element: HTMLElement): void => {
    options.onWindowChange(next);
    reported = { height: element.scrollHeight, tries: MAX_TRIES };
    if (element.scrollTop === lastSeenScrollTop) return;
    lastSeenScrollTop = element.scrollTop;
    clamped = true;
  };

  /**
   * How far the user scrolled since the last computation. When the content got shorter, the browser cut the offset to
   * the new end. That part is no user scroll.
   */
  const readUserScroll = (element: HTMLElement): number => {
    const scrollTop = element.scrollTop;
    const last = lastSeenScrollTop ?? scrollTop;
    const max = maxScrollTop(element);
    // The offset can have a fraction and `scrollHeight` has none, so a difference below 1 px does not count.
    if (last - max < 1) return scrollTop - last;
    return Math.abs(scrollTop - max) < 1 ? 0 : scrollTop - max;
  };

  /** Puts the anchor back at its distance from the viewport top, and returns the offset that does so. */
  const keepAnchor = (element: HTMLElement, top: number, from: Anchor, userScroll: number): number => {
    const scrollTop = element.scrollTop;
    let wanted = top - from.distance;
    if (userScroll !== 0) {
      // The items measured now moved the anchor when they rendered, and the user started from that wrong place. So the
      // place still counts, unless the user jumped to a place above the anchor or to the end of the list. New items
      // that are not rendered yet move the end, but a user who saw the cut offset already starts from there.
      const max = clamped ? maxScrollTop(element) : Math.max(maxScrollTop(element), listEnd(element));
      const jumped =
        Math.min(from.distance, 0) - userScroll >= element.clientHeight || (userScroll > 0 && max - scrollTop < 1);
      wanted = jumped ? scrollTop : (wanted - max < 1 ? wanted : max) + userScroll;
    }
    if (Math.abs(wanted - scrollTop) > 0.01) writeScrollTop(element, wanted);
    return wanted;
  };

  /**
   * Measures the rendered items and corrects the offset for what changed. Returns the offset the list needs when the
   * content is still too short for it.
   */
  const correctScroll = (
    element: HTMLElement,
    count: number,
    { userScroll, forceAlign }: { userScroll: number; forceAlign: boolean },
  ): number | undefined => {
    const targetChanged = measure();
    if (count === 0) {
      if (element.scrollTop !== 0) writeScrollTop(element, 0);
      return undefined;
    }
    if (pending) return alignPending(element, pending, forceAlign || targetChanged || clamped);
    const at = anchor ? anchorIndex(anchor, count) : -1;
    if (!anchor || at < 0) return undefined;
    const top = itemsOffset + offsetOf(at);
    const wanted = keepAnchor(element, top, anchor, userScroll);
    if (!isShort(element, wanted)) return undefined;
    anchor = { key: anchor.key, index: at, distance: top - wanted };
    return wanted;
  };

  /** Stores a window; gives whether it differs from the last one. */
  const store = (next: VirtualWindow): boolean => {
    if (sameWindow(current, next)) return false;
    current = next;
    return true;
  };

  /** The browser drops the offset of an element without a box, so it is written back before anything reads it. */
  const restorePlace = (element: HTMLElement): void => {
    hidden = false;
    if (lastSeenScrollTop !== undefined) writeScrollTop(element, lastSeenScrollTop);
  };

  function compute(scrollAsked = false): void {
    if (destroyed) return;
    const element = options.getScrollElement();
    attach(element);
    const count = options.getCount();
    if (!element || hasNoBox(element, element.clientHeight)) {
      // Nothing to measure: the place stays, and only the data changes the window.
      hidden = true;
      if (store(resolveAgain(current, count))) options.onWindowChange(current);
      return;
    }
    // Nothing could be read without a box or at scale 0, so a waiting alignment is applied now.
    const forceAlign = scrollAsked || hidden || scale === 0;
    if (hidden) restorePlace(element);
    readGeometry(element);
    follow(element, count, forceAlign);
    checkEnd(count);
  }

  const windowAt = (element: HTMLElement, scrollTop: number): VirtualWindow =>
    resolve(scrollTop - itemsOffset, element.clientHeight || initialViewportSize);

  /**
   * Whether the content can still get long enough for an offset: its window is new, or the last one is not rendered
   * yet. Otherwise the place is given up, so the list does not go there when it grows much later.
   */
  const canStillReach = (element: HTMLElement, wanted: number | undefined): boolean => {
    if (wanted === undefined) return false;
    if (!sameWindow(current, windowAt(element, wanted))) return true;
    if (reported?.height !== element.scrollHeight) return false;
    reported.tries -= 1;
    return reported.tries >= 0;
  };

  /** Corrects the offset, then works out the window there. */
  const follow = (element: HTMLElement, count: number, forceAlign: boolean): void => {
    const userScroll = readUserScroll(element);
    const targetGone = pending !== undefined && pending.index >= count;
    if (targetGone || (userScroll !== 0 && !forceAlign)) pending = undefined;
    const wanted = correctScroll(element, count, { userScroll, forceAlign });
    const unreached = pending || canStillReach(element, wanted) ? wanted : undefined;
    clamped = unreached !== undefined;
    awaitScale(element, scale === 0 && pending !== undefined);

    const scrollTop = element.scrollTop;
    lastSeenScrollTop = scrollTop;
    // While the items are not rendered the offset cannot be restored yet: the anchor and the window stay.
    if (unreached === undefined) captureAnchor(scrollTop, element.clientHeight);
    const next = windowAt(element, unreached ?? scrollTop);
    if (store(next)) report(next, element);
  };

  /** Where the anchor's key sits now: its old index when the key is still there, else a search; -1 when gone. */
  const anchorIndex = (from: Anchor, count: number): number => {
    if (from.index < count && getKey(from.index) === from.key) return from.index;
    for (let index = 0; index < count; index += 1) if (getKey(index) === from.key) return index;
    return -1;
  };

  const checkEnd = (count: number): void => {
    if (destroyed || count === 0 || current.range.end !== count) return;
    const key = getKey(count - 1);
    if (reachedCount === count && reachedKey === key) return;
    reachedCount = count;
    reachedKey = key;
    options.onEndReached?.();
  };

  compute();

  return {
    renderedWindow: () => current,
    update() {
      compute();
    },
    scrollToIndex(index, align = 'auto') {
      if (destroyed) return;
      const count = options.getCount();
      if (count === 0) return;
      pending = { index: Math.min(Math.max(Math.trunc(index), 0), count - 1), align };
      compute(true);
    },
    destroy() {
      if (destroyed) return;
      detach();
      destroyed = true;
    },
  };
}
