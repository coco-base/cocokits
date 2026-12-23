import type { VirtualScroll, VirtualScrollAlign, VirtualScrollOptions, VirtualWindow } from './types';
import { resolveVirtualWindow } from './window';

const DEFAULT_OVERSCAN = 3;

/** The first item visible at the top of the viewport and its distance from the viewport top. */
interface Anchor {
  readonly key: string | number;
  readonly index: number;
  readonly distance: number;
}

interface PendingAlign {
  readonly index: number;
  readonly align: VirtualScrollAlign;
}

function sameWindow(a: VirtualWindow, b: VirtualWindow): boolean {
  return (
    a.range.start === b.range.start &&
    a.range.end === b.range.end &&
    a.spaceBefore === b.spaceBefore &&
    a.spaceAfter === b.spaceAfter &&
    a.indexes.length === b.indexes.length &&
    a.indexes.every((index, position) => index === b.indexes[position])
  );
}

/** The scroll padding of the block axis, in px: the area a sticky header covers. */
function readScrollPadding(element: HTMLElement): { start: number; end: number } {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const read = (name: string): number => {
    const value = Number.parseFloat(style?.getPropertyValue(name) ?? '');
    return Number.isFinite(value) ? value : 0;
  };
  return { start: read('scroll-padding-block-start'), end: read('scroll-padding-block-end') };
}

/**
 * Starts a virtual scroll. It decides which items of a long list exist in the DOM and keeps the scroll position
 * steady when sizes or data change. It also scrolls to an index and reports the end of the list.
 *
 * @remarks
 * It loads nothing. The getters are called on every computation and never cached. `itemSize`,
 * `estimatedItemSize`, `overscan` and `initialViewportSize` are read once, so a list that changes one creates a
 * new instance. The first window is the one {@link resolveVirtualWindow} gives at offset 0 with
 * `initialViewportSize`, so a server render and the first client render agree. Call it after the list is mounted.
 * Call `update()` after every render of the list and `destroy()` when the list goes away. While attached, the module
 * sets `overflow-anchor: none` on the scroll element. An item is measured as its box height, so give items padding
 * or a gap, not a margin.
 *
 * @param options - The scroll element, the count, the item size and the callbacks.
 * @returns The virtual scroll. Call `destroy()` when you are done.
 * @example
 * const box = document.querySelector<HTMLElement>('.box')!;
 * const items = box.querySelector<HTMLElement>('.items')!;
 * const scroll = createVirtualScroll({
 *   getScrollElement: () => box,
 *   getItemsElement: () => items,
 *   getCount: () => 10_000,
 *   itemSize: 32,
 *   onWindowChange: (rendered) => {
 *     writeVirtualSpace(items, rendered);
 *     renderRows(rendered.indexes);
 *     scroll.update();
 *   },
 * });
 * // Later, when you are done:
 * scroll.destroy();
 */
export function createVirtualScroll(options: VirtualScrollOptions): VirtualScroll {
  const overscan = options.overscan ?? DEFAULT_OVERSCAN;
  const initialViewportSize = options.initialViewportSize ?? 0;
  const itemSize = options.itemSize;
  const estimate = options.estimatedItemSize;
  const estimateOf = (index: number): number => (typeof estimate === 'function' ? estimate(index) : (estimate ?? 0));
  const getKey = (index: number): string | number => options.getKey?.(index) ?? index;
  const measured = new Map<string | number, number>();
  const getItemSize = (index: number): number => itemSize ?? measured.get(getKey(index)) ?? estimateOf(index);

  const resolve = (scrollOffset: number, viewportSize: number): VirtualWindow =>
    resolveVirtualWindow({
      count: options.getCount(),
      getItemSize,
      scrollOffset,
      viewportSize,
      overscan,
      getKeptIndexes: options.getKeptIndexes,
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
  let lastCount: number | undefined;
  let reachedCount = -1;
  let reachedKey: string | number | undefined;

  const offsetOf = (index: number): number => {
    let total = 0;
    for (let at = 0; at < index; at += 1) total += getItemSize(at);
    return total;
  };

  /** The offset of the items element inside the scroll element's content, in px. */
  const readItemsOffset = (element: HTMLElement): number => {
    const items = options.getItemsElement?.();
    if (!items) return 0;
    return (
      items.getBoundingClientRect().top - element.getBoundingClientRect().top - element.clientTop + element.scrollTop
    );
  };

  const captureAnchor = (scrollTop: number, itemsOffset: number): void => {
    const count = options.getCount();
    let top = itemsOffset;
    for (let index = 0; index < count; index += 1) {
      const bottom = top + getItemSize(index);
      if (bottom > scrollTop || index === count - 1) {
        anchor = { key: getKey(index), index, distance: top - scrollTop };
        return;
      }
      top = bottom;
    }
    anchor = undefined;
  };

  /** Measures the rendered items; `targetChanged` is true when the target or an item before it changed size. */
  const measure = (target: PendingAlign | undefined): { targetChanged: boolean } => {
    let targetChanged = false;
    if (options.itemSize !== undefined) return { targetChanged };
    const count = options.getCount();
    const items = options.getRenderedItems();
    const targets = new Set<Element>();
    for (const { element, index } of items) {
      if (!element || index < 0 || index >= count) continue;
      targets.add(element);
      const size = element.getBoundingClientRect().height;
      const key = getKey(index);
      if (measured.get(key) === size) continue;
      measured.set(key, size);
      if (target && index <= target.index) targetChanged = true;
    }
    syncObserved(targets);
    return { targetChanged };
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
  };

  /** Writes the scroll offset and remembers what the element took, so it is not mistaken for a user scroll. */
  const writeScrollTop = (element: HTMLElement, value: number): void => {
    element.scrollTop = Math.max(0, value);
    lastSeenScrollTop = element.scrollTop;
  };

  /** The scroll offset that puts an item where `align` says. */
  const alignedScrollTop = (element: HTMLElement, itemsOffset: number, target: PendingAlign): number => {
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

  /** Applies the pending alignment again when asked; it ends once the target is measured and nothing moved. */
  const alignPending = (element: HTMLElement, itemsOffset: number, apply: boolean): void => {
    if (!pending) return;
    if (apply) {
      writeScrollTop(element, alignedScrollTop(element, itemsOffset, pending));
    } else if (itemSize !== undefined || measured.has(getKey(pending.index))) {
      pending = undefined;
    }
  };

  /** Puts the anchor back at its distance from the viewport top; returns the offset that does so. */
  const keepAnchor = (element: HTMLElement, itemsOffset: number): number | undefined => {
    if (!anchor) return undefined;
    const at = anchorIndex(anchor, options.getCount());
    if (at < 0) return undefined;
    const wanted = itemsOffset + offsetOf(at) - anchor.distance;
    if (Math.abs(wanted - element.scrollTop) > 0.01) writeScrollTop(element, wanted);
    return wanted;
  };

  /**
   * Reports the window. A list that writes the space now and renders the items later is too short in between, and
   * the browser clamps the offset at the next layout. Reading it here makes that layout happen, so the clamp is not
   * taken for a user scroll and the anchor is put back once the items render.
   */
  const report = (next: VirtualWindow, element: HTMLElement, sameData: boolean): void => {
    options.onWindowChange(next);
    if (destroyed || !sameData || element.scrollTop === lastSeenScrollTop) return;
    lastSeenScrollTop = element.scrollTop;
    clamped = true;
  };

  /**
   * Measures the rendered items and corrects the offset for what changed. Returns the offset the anchor needs when
   * `clampedBefore` and the content is still too short for it.
   */
  const correctScroll = (
    element: HTMLElement,
    itemsOffset: number,
    { userScrolled, forceAlign, clampedBefore }: Record<'userScrolled' | 'forceAlign' | 'clampedBefore', boolean>,
  ): number | undefined => {
    const { targetChanged } = measure(pending);
    let unreached: number | undefined;
    if (options.getCount() === 0) {
      if (element.scrollTop !== 0) writeScrollTop(element, 0);
    } else if (pending) {
      alignPending(element, itemsOffset, forceAlign || targetChanged);
    } else if (!userScrolled) {
      const wanted = keepAnchor(element, itemsOffset);
      if (clampedBefore && wanted !== undefined && Math.abs(wanted - element.scrollTop) > 1) unreached = wanted;
    }
    if (itemSize !== undefined) pending = undefined;
    return unreached;
  };

  function compute(forceAlign = false): void {
    if (destroyed) return;
    const element = options.getScrollElement();
    attach(element);
    if (!element) return;

    const count = options.getCount();
    const itemsOffset = readItemsOffset(element);
    const userScrolled = lastSeenScrollTop === undefined || element.scrollTop !== lastSeenScrollTop;
    if (userScrolled && !forceAlign) pending = undefined;
    const sameData = count === lastCount;
    lastCount = count;
    const unreached = correctScroll(element, itemsOffset, {
      userScrolled,
      forceAlign,
      clampedBefore: clamped && sameData,
    });
    clamped = unreached !== undefined;

    const scrollTop = element.scrollTop;
    lastSeenScrollTop = scrollTop;
    // While the items are not rendered the offset cannot be restored yet: the anchor and the window stay.
    if (unreached === undefined) captureAnchor(scrollTop, itemsOffset);
    const next = resolve((unreached ?? scrollTop) - itemsOffset, element.clientHeight || initialViewportSize);
    if (!sameWindow(current, next)) {
      current = next;
      report(next, element, sameData);
    }
    checkEnd(count);
  }

  /** Where the anchor's key sits now: its old index when the key is still there, else a search; -1 when gone. */
  const anchorIndex = (from: Anchor, count: number): number => {
    if (from.index < count && getKey(from.index) === from.key) return from.index;
    for (let index = 0; index < count; index += 1) if (getKey(index) === from.key) return index;
    return -1;
  };

  const checkEnd = (count: number): void => {
    if (count === 0 || current.range.end !== count) return;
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
