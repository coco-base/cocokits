import { deepActiveElement } from '../deep-active-element';
import { isScrollbarPress } from '../scrollbar-press';
import { TABBABLE } from './tabbables';

/** The two ways browsers tell where they put the caret; neither is everywhere. */
interface CaretReader {
  caretPositionFromPoint?: (x: number, y: number, options: { shadowRoots: ShadowRoot[] }) => CaretPosition | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
}

function isElement(node: EventTarget): node is HTMLElement {
  return (node as Node).nodeType === 1;
}

function takesFocus(node: EventTarget): boolean {
  return isElement(node) && node.matches(TABBABLE) && !node.matches(':disabled');
}

function isDraggable(node: EventTarget): boolean {
  return isElement(node) && (node.draggable || node.getAttribute('draggable') === 'true');
}

/** The shadow roots around an element, from the closest out. A caret inside one is hidden unless they are named. */
function shadowRootsAround(element: Element | undefined): ShadowRoot[] {
  const found: ShadowRoot[] = [];
  let root = element?.getRootNode();
  while (root && 'host' in root) {
    found.push(root as ShadowRoot);
    root = (root as ShadowRoot).host.getRootNode();
  }
  return found;
}

/** Whether the browser would put the caret of this press into one of the elements. */
function caretGoesInto(doc: Document, event: MouseEvent, elements: readonly HTMLElement[]): boolean {
  const reader = doc as unknown as CaretReader;
  const { clientX: x, clientY: y } = event;
  const node = reader.caretPositionFromPoint
    ? reader.caretPositionFromPoint(x, y, { shadowRoots: shadowRootsAround(elements[0]) })?.offsetNode
    : reader.caretRangeFromPoint?.(x, y)?.startContainer;
  return !!node && elements.some((element) => element.contains(node));
}

/**
 * Applies the rule of a press outside a field made of editable segments: such a press never puts the focus into a
 * segment, a focused segment loses it, and the press keeps its own effect. Call it from a `mousedown` listener on the
 * document.
 *
 * @remarks
 * A prevented press and a press that belongs to the field are left alone. So is a press on anything that takes focus
 * itself, anywhere on the composed path, and a press on a scrollbar. Every other press takes the focus off a segment.
 * Its default action is prevented only when the browser would put the caret, and with it the focus, into a segment;
 * a press on a draggable element keeps it even then.
 *
 * @param event - The `mousedown` on the document.
 * @param segments - The segment elements of the field.
 * @param belongs - Whether a node is part of the field or of the box around it.
 * @example
 * document.addEventListener('mousedown', (event) => {
 *   leaveOnEmptyPress(event, segments, (node) => box.contains(node));
 * });
 * @internal
 */
export function leaveOnEmptyPress(
  event: MouseEvent,
  segments: readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): void {
  const path = event.composedPath();
  const [target] = path;
  if (event.defaultPrevented || !target || !isElement(target)) return;
  // The whole path: a node in a shadow root of an element inside the field is not contained by the field.
  if (path.some((node) => 'nodeType' in node && belongs(node as Node))) return;
  const doc = target.ownerDocument;
  if (path.some(takesFocus) || isScrollbarPress(doc, event, target)) return;
  const active = deepActiveElement(doc) as HTMLElement | null;
  if (active && segments.includes(active)) active.blur();
  if (!path.some(isDraggable) && caretGoesInto(doc, event, segments)) event.preventDefault();
}
