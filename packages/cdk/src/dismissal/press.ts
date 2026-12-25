import { isInside, isModal } from './layer';
import type { Layer } from './layer';
import type { DismissReason } from './dismiss-reason';

/**
 * A press on a modal dialog's `::backdrop` targets the dialog itself, so it lies inside the layer by
 * containment; the pointer position tells it from a press on the dialog's own padding.
 */
function isBackdropPress(layer: Layer, event: MouseEvent | undefined, target: Node | null): boolean {
  const dialog = layer.getDialog?.();
  if (!event || !dialog || target !== dialog) return false;
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
  );
}

/** A modal ignores a secondary-button press and a ctrl+primary press. */
function modalIgnores(event: MouseEvent | undefined): boolean {
  return !!event && (event.button !== 0 || event.ctrlKey);
}

/**
 * The layers that get an intent for an outside press or a focus-out, from the top down. A layer that
 * contains the target ends the walk (a modal's backdrop does not count as containing); a layer that
 * does not listen is skipped; a modal always ends the walk, because nothing below it gets the event,
 * and is collected only when it listens and the press counts for it; an exiting modal ends it with no
 * intent. The result is decided when the press starts, so a touch press can dispatch it on `click`.
 */
export function collectLayers(
  layers: readonly Layer[],
  reason: DismissReason,
  target: Node | null,
  press?: MouseEvent,
): Layer[] {
  const found: Layer[] = [];
  for (let index = layers.length - 1; index >= 0; index -= 1) {
    const layer = layers[index];
    if (!layer) continue;
    const modal = isModal(layer);
    if (isInside(layer, target, layers) && !isBackdropPress(layer, press, target)) break;
    if (layer.exited) {
      if (modal) break;
      continue;
    }
    const listens = layer.dismissOn.has(reason);
    if (modal) {
      if (listens && !modalIgnores(press)) found.push(layer);
      break;
    }
    if (listens) found.push(layer);
  }
  return found;
}
