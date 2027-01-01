/** The height of the scroll box, in px. */
export const VIEWPORT = 100;

/** The index a row shows. */
export const indexOf = (row: Element): number => Number((row as HTMLElement).dataset['index']);

const px = (text: string): number => Number.parseFloat(text) || 0;

/** As in a browser: a detached element and one in a `display: none` tree have no box. */
const isHidden = (element: HTMLElement): boolean => {
  for (let at: HTMLElement | null = element; at; at = at.parentElement) if (at.style.display === 'none') return true;
  return !element.isConnected;
};

/**
 * Gives jsdom the layout of a list: `.box` scrolls and holds an optional `.header` (40 px) and `.items`, which holds
 * the `.item` rows. A box that is too short clamps the scroll offset, so a list that writes no space cannot scroll.
 * Returns the function that takes the layout away.
 */
export function installLayout(sizeOf: (index: number) => number): () => void {
  const offsets = new WeakMap<Element, number>();
  const contentOf = (element: HTMLElement): number =>
    Array.from(element.children).reduce((sum, child) => sum + heightOf(child as HTMLElement), 0);
  const heightOf = (element: HTMLElement): number => {
    if (isHidden(element)) return 0;
    if (element.matches('.box')) return VIEWPORT;
    if (element.matches('.header')) return 40;
    if (element.matches('.item')) return sizeOf(indexOf(element));
    return px(element.style.paddingBlockStart) + contentOf(element) + px(element.style.paddingBlockEnd);
  };
  const topOf = (element: HTMLElement): number => {
    const parent = element.parentElement;
    if (!parent || isHidden(element) || element.matches('.box')) return 0;
    const before = Array.from(parent.children).slice(0, Array.from(parent.children).indexOf(element));
    const start = parent.matches('.box') ? -parent.scrollTop : topOf(parent) + px(parent.style.paddingBlockStart);
    return before.reduce((sum, child) => sum + heightOf(child as HTMLElement), start);
  };
  const clamp = (box: HTMLElement, value: number): number =>
    isHidden(box) ? 0 : Math.max(0, Math.min(value, contentOf(box) - VIEWPORT));
  const rectOf = (element: HTMLElement): DOMRect => {
    const top = topOf(element);
    const height = heightOf(element);
    return { top, height, bottom: top + height } as DOMRect;
  };
  const members: PropertyDescriptorMap & ThisType<HTMLElement> = {
    clientHeight: {
      get() {
        return heightOf(this);
      },
    },
    offsetHeight: {
      get() {
        return heightOf(this);
      },
    },
    scrollHeight: {
      get() {
        return isHidden(this) ? 0 : Math.max(VIEWPORT, contentOf(this));
      },
    },
    scrollTop: {
      get() {
        const offset = clamp(this, offsets.get(this) ?? 0);
        offsets.set(this, offset);
        return offset;
      },
      set(value: number) {
        offsets.set(this, clamp(this, value));
      },
    },
    getBoundingClientRect: {
      value() {
        return rectOf(this);
      },
    },
    getClientRects: {
      value() {
        return isHidden(this) ? [] : [rectOf(this)];
      },
    },
  };
  const proto = HTMLElement.prototype;
  const before = Object.keys(members).map((name) => [name, Object.getOwnPropertyDescriptor(proto, name)] as const);
  Object.entries(members).forEach(([name, member]) => {
    Object.defineProperty(proto, name, { ...member, configurable: true });
  });
  return () => {
    before.forEach(([name, member]) => {
      if (member) Object.defineProperty(proto, name, member);
      else Reflect.deleteProperty(proto, name);
    });
  };
}
