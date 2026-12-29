import { createIntent } from './dismiss-intent';
import { createIosCursor } from './ios-cursor';
import { isModal, orderLayers, parentOf } from './layer';
import type { Layer } from './layer';
import { raise, watchPressAndFocus } from './press-and-focus';

interface DocumentStack {
  /** Registration order; use {@link orderLayers} for the stack. */
  readonly layers: Layer[];
  readonly cursor: ReturnType<typeof createIosCursor>;
  /** Call it when the layers changed. */
  readonly sync: () => void;
  readonly stop: () => void;
}

const stacks = new WeakMap<Document, DocumentStack>();

/** `keyCode` 229 is how Safari reports the key that ends an IME composition, after `isComposing` is already false. */
const IME_KEY_CODE = 229;

function isComposing(event: KeyboardEvent): boolean {
  return event.isComposing || Reflect.get(event, 'keyCode') === IME_KEY_CODE;
}

/** The layers that can take an event: an exited layer takes none, but an exited modal still stands in the way. */
function active(layers: readonly Layer[]): Layer[] {
  return orderLayers(layers).filter((layer) => !layer.exited || isModal(layer));
}

function start(doc: Document, layers: Layer[]): Pick<DocumentStack, 'sync' | 'stop'> {
  // An Escape keydown is in flight until its default action (the dialog's `cancel`) has run.
  let escapeInFlight = false;
  let clearInFlight: ReturnType<typeof setTimeout> | undefined;
  // A refused `cancel` that the browser would not let us prevent (not cancelable: its close watcher) closes the dialog
  // anyway, and the `close` event is queued as a later task. The mark waits for that event, with no timer.
  let forcedClose: HTMLDialogElement | null = null;

  const watch = watchPressAndFocus(doc, layers);

  const onKeyDownStart = (event: KeyboardEvent): void => {
    watch.end();
    if (event.key !== 'Escape') return;
    escapeInFlight = true;
    clearTimeout(clearInFlight);
    clearInFlight = setTimeout(() => {
      escapeInFlight = false;
    }, 0);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event)) return;
    const top = active(layers).at(-1);
    if (!top) return;
    if (top.exited) {
      // An exiting modal is still shown: Escape must neither close it natively nor reach a layer below it.
      event.preventDefault();
      return;
    }
    if (!top.dismissOn.has('escape')) return;
    // Prevented after the intent, so a handler that refuses is the first to prevent the keydown.
    raise([top], 'escape', event);
    event.preventDefault();
  };

  const onCancel = (event: Event): void => {
    if (event.defaultPrevented || !layers.some((layer) => layer.getDialog?.() === event.target)) return;
    event.preventDefault();
    // A keydown that an inner element stopped still ends in a native `cancel`; it is not a close request.
    if (escapeInFlight) return;
    const top = active(layers).at(-1);
    if (!top || top.exited || !top.dismissOn.has('escape')) return;
    if (!raise([top], 'escape', event)) return;
    forcedClose = event.cancelable ? null : (event.target as HTMLDialogElement);
  };

  const onClose = (event: Event): void => {
    const dialog = forcedClose;
    if (!dialog || event.target !== dialog) return;
    forcedClose = null;
    const owner = layers.find((layer) => layer.getDialog?.() === dialog && !layer.destroyed && !layer.exited);
    if (owner) owner.onDismiss(createIntent('escape', event, false));
  };

  doc.addEventListener('keydown', onKeyDownStart, true);
  doc.addEventListener('keydown', onKeyDown);
  doc.addEventListener('cancel', onCancel, true);
  doc.addEventListener('close', onClose, true);
  const stop = (): void => {
    clearTimeout(clearInFlight);
    watch.stop();
    doc.removeEventListener('close', onClose, true);
    doc.removeEventListener('keydown', onKeyDownStart, true);
    doc.removeEventListener('keydown', onKeyDown);
    doc.removeEventListener('cancel', onCancel, true);
  };
  // After the task: a framework that adds the layer in an effect must not track what the elements are read from.
  const sync = (): void => {
    queueMicrotask(() => {
      watch.sync();
    });
  };
  return { sync, stop };
}

function syncCursor(stack: DocumentStack): void {
  stack.cursor.sync(stack.layers.some((layer) => !layer.exited && layer.dismissOn.has('outside-press')));
}

/** @internal Adds a layer on top of the document's stack; the first one starts the listeners. */
export function addLayer(doc: Document, layer: Layer): void {
  let stack = stacks.get(doc);
  if (!stack) {
    const layers: Layer[] = [];
    stack = { layers, cursor: createIosCursor(doc), ...start(doc, layers) };
    stacks.set(doc, stack);
  }
  stack.layers.push(layer);
  stack.sync();
  syncCursor(stack);
}

/** @internal Whether an open layer above this one, opened from it, closes when the focus leaves it. */
export function hasFocusedChild(doc: Document, layer: Layer): boolean {
  const children = stacks.get(doc)?.layers.filter((other) => !other.exited && parentOf(other) === layer) ?? [];
  return children.some((child) => child.dismissOn.has('focus-out') || hasFocusedChild(doc, child));
}

/** @internal Marks a layer exited: it raises no intent from now on. */
export function exitLayer(doc: Document, layer: Layer): void {
  layer.exited = true;
  const stack = stacks.get(doc);
  if (stack) syncCursor(stack);
}

/** @internal Removes a layer; the last one stops the listeners. */
export function removeLayer(doc: Document, layer: Layer): void {
  layer.destroyed = true;
  const stack = stacks.get(doc);
  if (!stack) return;
  const index = stack.layers.indexOf(layer);
  if (index >= 0) stack.layers.splice(index, 1);
  stack.sync();
  syncCursor(stack);
  if (stack.layers.length === 0) {
    stack.stop();
    stacks.delete(doc);
  }
}
