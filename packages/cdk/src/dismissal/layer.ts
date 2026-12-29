import { containsDeep } from '@cocokits/utils';
import { shadowRootsAround } from '../shadow-roots';
import type { DismissIntent } from './dismiss-intent';
import type { DismissReason } from './dismiss-reason';

/** @internal One registered overlay in a document's stack. */
export interface Layer {
  readonly getInside: () => readonly (Element | null)[];
  readonly getDialog: (() => HTMLDialogElement | null) | undefined;
  readonly onDismiss: (intent: DismissIntent) => void;
  readonly dismissOn: ReadonlySet<DismissReason>;
  readonly getParent: (() => object | null) | undefined;
  /** A barrier without a native dialog (a popover that makes the outside inert). */
  readonly modal: boolean;
  /** Stops intents; a modal stays a barrier until it is destroyed. */
  exited: boolean;
  destroyed: boolean;
}

/** @internal The layer behind a public handle, for `getParent`. */
export const layerOf: WeakMap<object, Layer> = new WeakMap<object, Layer>();

/**
 * A modal layer is a barrier: everything below it is out of reach. It is the one with a native dialog, except
 * while that dialog is open without being modal, and a layer made `modal` by the adapter.
 */
export function isModal(layer: Layer): boolean {
  if (layer.modal) return true;
  const dialog = layer.getDialog?.();
  if (layer.getDialog === undefined) return false;
  return !(dialog?.open && !dialog.matches(':modal'));
}

/** @internal The live layer this one opened from, read when the stack is used. */
export function parentOf(layer: Layer): Layer | undefined {
  const handle = layer.getParent?.() ?? null;
  const parent = handle ? layerOf.get(handle) : undefined;
  return parent && !parent.destroyed && parent !== layer ? parent : undefined;
}

/**
 * @internal The stack from bottom to top: registration order, except that a layer is always above the
 * layer it opened from, whatever order the framework registered them in.
 */
export function orderLayers(layers: readonly Layer[]): Layer[] {
  const result: Layer[] = [];
  const visiting = new Set<Layer>();
  const visit = (layer: Layer): void => {
    if (result.includes(layer) || visiting.has(layer)) return;
    visiting.add(layer);
    const parent = parentOf(layer);
    if (parent && layers.includes(parent)) visit(parent);
    result.push(layer);
  };
  layers.forEach(visit);
  return result;
}

/** Whether the target is in the layer's own elements or in a layer opened from it. */
export function isInside(
  layer: Layer,
  target: Node | null,
  layers: readonly Layer[],
  seen: Set<Layer> = new Set<Layer>(),
): boolean {
  if (!target || seen.has(layer)) return false;
  seen.add(layer);
  if (layer.getInside().some((element) => element && containsDeep(element, target))) return true;
  return layers.some((other) => parentOf(other) === layer && isInside(other, target, layers, seen));
}

/** What the focus or the press reached in a shadow root, or `null` when the root cannot tell. */
function reachedIn(root: ShadowRoot, event: Event): Element | null {
  if (event.type === 'focusin') return root.activeElement;
  const { clientX, clientY } = event as MouseEvent;
  // A script can send a press without a point; the corner of the page then says nothing.
  if (!event.isTrusted && clientX === 0 && clientY === 0) return null;
  const found = (root as Partial<ShadowRoot>).elementFromPoint?.(clientX, clientY) ?? null;
  return found?.getRootNode() === root ? found : null;
}

/**
 * @internal The deepest target of a focus or a press. An event shows what is in an open shadow root. Of a closed one it
 * shows only the host, so the roots around the known elements are asked.
 */
export function eventTarget(event: Event, known: readonly (Element | null)[]): Node | null {
  let target = (event.composedPath()[0] ?? event.target) as Node | null;
  for (const root of known.flatMap((element) => shadowRootsAround(element).reverse())) {
    if (root.host === target) target = reachedIn(root, event) ?? target;
  }
  return target;
}
