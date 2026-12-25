/** A press on the page's scrollbar targets the root element beyond its client area. */
function isRootScrollbarPress(doc: Document, event: MouseEvent): boolean {
  const root = doc.documentElement;
  const view = doc.defaultView;
  const gutter = view ? Math.max(0, view.innerWidth - root.clientWidth) : 0;
  const rtl = view?.getComputedStyle(root).direction === 'rtl';
  const horizontal = rtl ? gutter > 0 && event.clientX < gutter : event.clientX > root.clientWidth;
  return horizontal || event.clientY > root.clientHeight;
}

/** The width of a border pair, in px. */
function borders(first: string, second: string): number {
  return (Number.parseFloat(first) || 0) + (Number.parseFloat(second) || 0);
}

/** A press on a scroller's scrollbar targets the scroller itself, outside its client area. */
function isElementScrollbarPress(element: HTMLElement, view: Window, event: MouseEvent): boolean {
  const style = view.getComputedStyle(element);
  const verticalBar =
    element.offsetWidth - element.clientWidth - borders(style.borderLeftWidth, style.borderRightWidth) > 0;
  const horizontalBar =
    element.offsetHeight - element.clientHeight - borders(style.borderTopWidth, style.borderBottomWidth) > 0;
  if (!verticalBar && !horizontalBar) return false;
  const rect = element.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const outsideX = x < element.clientLeft || x >= element.clientLeft + element.clientWidth;
  const outsideY = y < element.clientTop || y >= element.clientTop + element.clientHeight;
  return (verticalBar && outsideX) || (horizontalBar && outsideY);
}

/** Whether the press hit a scrollbar of the page or of any scroller: that is scrolling, not an outside press. */
export function isScrollbarPress(doc: Document, event: MouseEvent, target: Node | null): boolean {
  if (target === doc.documentElement) return isRootScrollbarPress(doc, event);
  const view = doc.defaultView;
  if (target?.nodeType !== 1 || !view) return false;
  return isElementScrollbarPress(target as HTMLElement, view, event);
}
