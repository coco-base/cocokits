import { createVirtualScroll, writeVirtualSpace } from '../index';
import type { VirtualItemElement, VirtualRange, VirtualScroll, VirtualWindow } from '../index';

export const SCROLL_TOP_ON_SCREEN = 100;

export interface HarnessOptions {
  count: number;
  /** `itemSize` for fixed sizes; `estimatedItemSize` plus the real sizes below for measured ones. */
  itemSize?: number;
  estimatedItemSize?: number;
  /** The size every rendered item really has. */
  real?: (index: number) => number;
  viewport?: number;
  itemsOffset?: number;
  /** A fixed `scrollHeight`; by default the offset, the rendered space and items. */
  scrollHeight?: number;
  /** Items go into wrappers of this many indexes (one wrapper level). */
  groupSize?: number;
  initialViewportSize?: number;
  overscan?: number;
  /** A window writes only its space; `commit()` renders its items later. The scroll offset clamps to the content. */
  deferred?: boolean;
  /** The list is mounted in a `display: none` parent. */
  hidden?: boolean;
}

/** A stand-in for the browser's observer; `resize` reports the element to every observer that watches it. */
export function stubResizeObserver(): { resize: (element: Element) => void; restore: () => void } {
  const observers = new Set<{ targets: Set<Element>; report: () => void }>();
  class Stub {
    private readonly entry: { targets: Set<Element>; report: () => void };
    constructor(report: () => void) {
      this.entry = { targets: new Set<Element>(), report };
      observers.add(this.entry);
    }
    observe(element: Element): void {
      this.entry.targets.add(element);
    }
    unobserve(element: Element): void {
      this.entry.targets.delete(element);
    }
    disconnect(): void {
      this.entry.targets.clear();
    }
  }
  const view = window as unknown as { ResizeObserver: unknown };
  const before = view.ResizeObserver;
  view.ResizeObserver = Stub;
  return {
    resize: (element) => {
      observers.forEach(({ targets, report }) => {
        if (targets.has(element)) report();
      });
    },
    restore: () => {
      view.ResizeObserver = before;
    },
  };
}

/** A list in jsdom with stubbed geometry: the window renders item elements whose boxes follow the module's space. */
export class Harness {
  readonly scroll: HTMLElement = document.createElement('div');
  readonly list: HTMLElement = document.createElement('div');
  readonly items: HTMLElement = document.createElement('div');
  readonly wrappers: HTMLElement[] = [];
  readonly elements: Map<number, HTMLElement> = new Map<number, HTMLElement>();
  readonly windows: VirtualWindow[] = [];
  /** Every index ever rendered: the module measured each of them. */
  readonly everRendered: Set<number> = new Set<number>();
  count: number;
  viewport: number;
  /** The scale of a CSS transform on the scroll element: it changes the client rects only. */
  scale = 1;
  /** The indexes the list renders with `display: none`. */
  readonly noBox: Set<number> = new Set<number>();
  keys: ((index: number) => string | number) | undefined;
  kept: (range: VirtualRange) => readonly number[] = () => [];
  endReached = 0;
  vs: VirtualScroll;
  private hidden: boolean;
  private frames: (() => void)[] = [];
  private current: VirtualWindow | undefined;
  private committed: readonly number[] = [];

  constructor(private readonly options: HarnessOptions) {
    this.count = options.count;
    this.viewport = options.viewport ?? 240;
    this.hidden = options.hidden ?? false;
    const win = window as unknown as { requestAnimationFrame: unknown; cancelAnimationFrame: unknown };
    win.requestAnimationFrame = (callback: () => void) => this.frames.push(callback);
    win.cancelAnimationFrame = (id: number) => {
      this.frames[id - 1] = () => undefined;
    };
    this.list.append(this.items);
    this.scroll.append(this.list);
    document.body.append(this.scroll);
    Object.defineProperty(this.scroll, 'clientHeight', { get: () => (this.hidden ? 0 : this.viewport) });
    Object.defineProperty(this.scroll, 'scrollHeight', {
      // A whole number, as in a browser.
      get: () => (this.hidden ? 0 : Math.round(this.contentHeight())),
    });
    this.place(
      this.scroll,
      () => SCROLL_TOP_ON_SCREEN,
      () => this.viewport,
    );
    this.place(
      this.items,
      () => SCROLL_TOP_ON_SCREEN + this.itemsOffset - this.scroll.scrollTop,
      () => this.itemsHeight(),
    );
    if (options.deferred) this.clampScrollTop();
    for (let group = 0; options.groupSize && group * options.groupSize < options.count; group += 1) {
      const wrapper = document.createElement('div');
      this.wrappers.push(wrapper);
    }
    if (options.groupSize) {
      const backdrop = document.createElement('div');
      this.items.append(backdrop, ...this.wrappers);
    }
    this.vs = this.start();
  }

  get itemsOffset(): number {
    return this.options.itemsOffset ?? 0;
  }

  real(index: number): number {
    return this.options.real?.(index) ?? this.options.itemSize ?? 0;
  }

  /** Gives an element a box: none while hidden, and client rects that a transform scales. */
  private place(element: HTMLElement, top: () => number, height: () => number): void {
    const box = () =>
      this.hidden
        ? rect(0, 0)
        : rect(SCROLL_TOP_ON_SCREEN + (top() - SCROLL_TOP_ON_SCREEN) * this.scale, height() * this.scale);
    element.getBoundingClientRect = box;
    element.getClientRects = () => (this.hidden ? [] : [box()]) as unknown as DOMRectList;
    Object.defineProperty(element, 'offsetHeight', { get: () => (this.hidden ? 0 : Math.round(height())) });
  }

  /** The list gets `display: none`. Its scroll offset is lost, as in a browser that does not keep it. */
  hide(): void {
    this.hidden = true;
    this.scroll.scrollTop = 0;
  }

  show(): void {
    this.hidden = false;
  }

  private contentHeight(): number {
    return this.options.scrollHeight ?? this.itemsOffset + this.itemsHeight();
  }

  private itemsHeight(): number {
    const window = this.current;
    if (!window) return 0;
    return window.spaceBefore + window.spaceAfter + this.committed.reduce((sum, index) => sum + this.real(index), 0);
  }

  /** As a browser does at layout: the offset never passes the end of the content. */
  private clampScrollTop(): void {
    let offset = 0;
    const clamp = (value: number) =>
      Math.max(0, Math.min(value, (this.hidden ? 0 : this.contentHeight()) - this.viewport));
    Object.defineProperty(this.scroll, 'scrollTop', {
      get: () => (offset = clamp(offset)),
      set: (value: number) => {
        offset = clamp(value);
      },
    });
  }

  private start(): VirtualScroll {
    const { options } = this;
    const common = {
      getScrollElement: () => this.scroll,
      getItemsElement: () => (options.itemsOffset === undefined ? null : this.items),
      getCount: () => this.count,
      getKey: (index: number) => (this.keys ? this.keys(index) : index),
      getKeptIndexes: (range: VirtualRange) => this.kept(range),
      overscan: options.overscan,
      initialViewportSize: options.initialViewportSize,
      onWindowChange: (rendered: VirtualWindow) => {
        this.windows.push(rendered);
        if (options.deferred) this.writeSpace(rendered);
        else this.render(rendered);
      },
      onEndReached: () => {
        this.endReached += 1;
      },
    };
    const vs =
      options.itemSize !== undefined
        ? createVirtualScroll({ ...common, itemSize: options.itemSize })
        : createVirtualScroll({
            ...common,
            estimatedItemSize: options.estimatedItemSize ?? 32,
            getRenderedItems: (): VirtualItemElement[] =>
              [...this.elements].map(([index, element]) => ({ element, index })),
          });
    this.render(vs.renderedWindow());
    return vs;
  }

  /** Renders the indexes as elements in index order and writes the space, as an adopting list does. */
  render(rendered: VirtualWindow): void {
    this.writeSpace(rendered);
    this.commit();
  }

  private writeSpace(rendered: VirtualWindow): void {
    this.current = rendered;
    writeVirtualSpace(this.items, rendered);
  }

  /** Renders the items of the last window. */
  commit(): void {
    const indexes = this.current?.indexes ?? [];
    this.committed = indexes;
    indexes.forEach((index) => this.everRendered.add(index));
    this.elements.clear();
    const { groupSize } = this.options;
    const parents = groupSize ? this.wrappers : [this.items];
    parents.forEach((parent) => {
      parent.replaceChildren();
    });
    for (const index of indexes) {
      const element = document.createElement('div');
      this.place(
        element,
        () => this.topOf(index),
        () => this.real(index),
      );
      if (this.noBox.has(index)) {
        element.getBoundingClientRect = () => rect(0, 0);
        element.getClientRects = () => [] as unknown as DOMRectList;
      }
      this.elements.set(index, element);
      parents[groupSize ? Math.floor(index / groupSize) : 0]?.append(element);
    }
  }

  /** The top of a rendered item, as the browser would lay it out. */
  topOf(index: number): number {
    const window = this.current;
    if (!window) return 0;
    let top = SCROLL_TOP_ON_SCREEN + this.itemsOffset - this.scroll.scrollTop + window.spaceBefore;
    for (const at of this.committed) {
      if (at >= index) break;
      top += this.real(at);
    }
    return top;
  }

  /** The top of a rendered item below the top of the scroll box. */
  offsetInBox(index: number): number {
    return this.topOf(index) - SCROLL_TOP_ON_SCREEN;
  }

  runFrames(): void {
    const frames = this.frames;
    this.frames = [];
    frames.forEach((frame) => {
      frame();
    });
  }

  /** Renders and measures until nothing changes, as the host's render and `update()` calls do. */
  settle(): void {
    for (let round = 0; round < 20; round += 1) {
      const before = this.windows.length;
      const top = this.scroll.scrollTop;
      this.vs.update();
      if (this.windows.length === before && this.scroll.scrollTop === top) return;
    }
  }

  scrollTo(top: number): void {
    this.scroll.scrollTop = top;
    this.scroll.dispatchEvent(new Event('scroll'));
    this.runFrames();
    this.settle();
  }
}

function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    left: 0,
    right: 0,
    width: 0,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  };
}
