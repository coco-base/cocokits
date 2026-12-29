import { containsDeep } from '@cocokits/utils';
import { deepActiveElement } from '../deep-active-element';
import { shadowRootsAround } from '../shadow-roots';
import { isElement, isFocusable, startsDrag } from './press-path';

/** The two ways browsers tell where they put the caret. */
interface CaretReader {
  caretPositionFromPoint?: (x: number, y: number, options: { shadowRoots: ShadowRoot[] }) => CaretPosition | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
}

/** Whether the browser would put the caret of this press, and with it the focus, into one of the elements. */
function caretGoesInto(doc: Document, event: MouseEvent, elements: readonly HTMLElement[]): boolean {
  const reader = doc as unknown as CaretReader;
  const { clientX: x, clientY: y } = event;
  const node = reader.caretPositionFromPoint
    ? reader.caretPositionFromPoint(x, y, { shadowRoots: shadowRootsAround(elements[0]) })?.offsetNode
    : reader.caretRangeFromPoint?.(x, y)?.startContainer;
  return !!node && elements.some((element) => element.contains(node));
}

/** Whether Shift and a press extend a text selection of the page, so that the caret of the press starts nothing. */
function extendsSelection(doc: Document, event: MouseEvent, segments: readonly HTMLElement[]): boolean {
  const active = deepActiveElement(doc);
  const start = doc.getSelection()?.anchorNode ?? null;
  if (!event.shiftKey || !start || !active || !containsDeep(active, start)) return false;
  return !segments.some((segment) => segment.contains(start));
}

/** What was pressed, as the tree of the segments sees it. The document sees only the host of a closed shadow root. */
function pressedNear(segment: HTMLElement, event: MouseEvent): Element | null {
  const root = segment.getRootNode() as Partial<DocumentOrShadowRoot>;
  return root.elementFromPoint?.(event.clientX, event.clientY) ?? null;
}

/** Takes the selected text away, as a press does. A right press keeps it, but not a caret in a segment: keys would still go there. */
function clearSelection(event: MouseEvent, view: Window, segments: readonly HTMLElement[]): void {
  const selection = view.getSelection();
  const start = selection?.anchorNode ?? null;
  if (event.button === 0 || segments.some((segment) => segment.contains(start))) selection?.removeAllRanges();
}

const MODIFIER_KEYS = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta'];

/** Whether the press can go on after the event: a mouse button is still down, or the key is one that is held in a drag. */
function pressGoesOn(event: Event): boolean {
  if (event.type === 'keydown') {
    const { key, repeat } = event as KeyboardEvent;
    return repeat || MODIFIER_KEYS.includes(key);
  }
  // A mouse sends `pointerdown` only when no button was down before, so its button belongs to a new press.
  return event.type !== 'pointerdown' && (event as MouseEvent).buttons > 0;
}

/** Runs `start` each time this press begins to select text, and `end` when the press has ended. */
function onSelect(view: Window, roots: readonly Node[], start: (event: Event) => void, end?: () => void): void {
  const ended = new AbortController();
  const options = { capture: true, signal: ended.signal };
  // The event does not leave a shadow root, so each root is listened to.
  for (const root of roots) root.addEventListener('selectstart', start, options);
  // A drag of the mouse asks again. Not every press ends with a `mouseup`, so whatever the user does next ends it too.
  for (const type of ['mouseup', 'dragend', 'contextmenu', 'mousemove', 'pointerdown', 'keydown']) {
    view.addEventListener(
      type,
      (event) => {
        if (pressGoesOn(event)) return;
        ended.abort();
        end?.();
      },
      options,
    );
  }
}

/** Lets the press run its course, but place no caret: the browser asks with `selectstart` before it does. */
function refuseCaret(event: MouseEvent, view: Window, segments: readonly HTMLElement[], roots: readonly Node[]): void {
  onSelect(view, roots, (start) => {
    start.preventDefault();
    clearSelection(event, view, segments);
  });
}

/** Whether the engine is WebKit. Chromium keeps the number 537 in its name for good. */
function isWebKit(view: Window): boolean {
  return /AppleWebKit\/(?!537\.)/.test(view.navigator.userAgent);
}

/**
 * Lets the press select text across the segments. Chromium gives the focus to an editable element that such a selection
 * reaches backwards, but not to an inert one. Not before the selection starts: a focused segment would lose the focus
 * also to a press that moves none. WebKit gives no such focus, and in a shadow root its selection would end before an
 * inert segment.
 */
function refuseSelectionFocus(view: Window, segments: readonly HTMLElement[], roots: readonly Node[]): void {
  if (isWebKit(view)) return;
  const own = segments.filter((segment) => !segment.hasAttribute('inert'));
  const setInert = (inert: boolean): void => {
    for (const segment of own) segment.toggleAttribute('inert', inert);
  };
  onSelect(
    view,
    roots,
    () => {
      setInert(true);
    },
    () => {
      setInert(false);
    },
  );
}

/** Whether text cannot be selected at the element. The browser then places no caret and keeps the selection. */
function isUnselectable(element: Element, view: Window): boolean {
  const style = view.getComputedStyle(element);
  return (style.getPropertyValue('user-select') || style.getPropertyValue('-webkit-user-select')) === 'none';
}

/**
 * Whether the pressed element may have a closed shadow root, which hides its `selectstart`: only the whole press can be
 * refused then. A custom element without a root looks the same, so not where that would cost a drag or the selection.
 */
function mayHideCaret(path: readonly EventTarget[], target: Element, view: Window): boolean {
  if (target.shadowRoot || !view.customElements.get(target.localName)) return false;
  return !startsDrag(path) && !isUnselectable(target, view);
}

/** Refuses the whole press. The focus goes where the press would have put it: to the focusable element around, or to the page. */
function refusePress(event: MouseEvent, view: Window, segments: readonly HTMLElement[]): void {
  event.preventDefault();
  const box = event.composedPath().find(isFocusable);
  if (box) box.focus({ preventScroll: true, focusVisible: false });
  else (deepActiveElement(view.document) as HTMLElement | null)?.blur();
  clearSelection(event, view, segments);
}

/**
 * Applies the rule of a press outside a field made of editable segments: such a press never puts the caret, and with it
 * the focus, into a segment. Everything else of the press is the browser's own. Call it from a `mousedown` listener on
 * the document.
 *
 * @remarks
 * A prevented press and a press that belongs to the field are left alone. Before a browser places a caret it sends a
 * cancelable `selectstart`: that event is prevented, not the press, so the focus, a drag, a resize and the next Tab work
 * as on any page. Where the caret goes elsewhere, text can be selected across the field. The segments are `inert` from the
 * start of the selection to the end of the press, but not in WebKit, which needs no such help. A registered custom element without a visible shadow root may hide
 * that event; there the press itself is prevented, and the focus goes to the focusable element around it, or to the page.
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
  if (path.some((node) => 'nodeType' in node && belongs(node as Node))) return;
  const editable = segments.filter((segment) => segment.matches('[contenteditable="true"]'));
  const [first] = editable;
  if (!first) return;
  // The document sees only the host of a closed shadow root. The tree of the segments knows what was pressed in it.
  const pressed = pressedNear(first, event);
  if (pressed && belongs(pressed)) return;
  const doc = target.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  const roots = [doc, target.getRootNode(), first.getRootNode()];
  if (!caretGoesInto(doc, event, editable) || extendsSelection(doc, event, segments)) {
    refuseSelectionFocus(view, editable, roots);
  } else if (pressed === target && mayHideCaret(path, target, view)) refusePress(event, view, editable);
  else refuseCaret(event, view, editable, roots);
}
