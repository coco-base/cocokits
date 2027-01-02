import { Location } from '@angular/common';
import type { Injector, ModelSignal, OutputEmitterRef } from '@angular/core';
import type { DialogChangeDetails } from './dialog-types';

/**
 * Calls `onNavigate` when the location changes, for the `closeOnNavigation` of a dialog.
 *
 * @param injector - Gives the `Location`. It is asked for here, in the browser only: `Location` reads the DOM when it is created.
 * @param mode - `true` and `'pop-state'` watch the history and the hash, `'url-change'` watches every URL change, anything else watches nothing.
 * @param onNavigate - Called on each change.
 * @returns The function that stops watching.
 * @internal
 */
export function watchNavigation(
  injector: Injector,
  mode: boolean | 'pop-state' | 'url-change' | undefined,
  onNavigate: () => void,
): () => void {
  if (mode !== true && mode !== 'pop-state' && mode !== 'url-change') return () => undefined;
  const location = injector.get(Location);
  if (mode === 'url-change') return location.onUrlChange(onNavigate);
  const subscription = location.subscribe(onNavigate);
  return () => {
    subscription.unsubscribe();
  };
}

/**
 * Closes a declarative dialog when the location changes, and reports it once with the reason `close`.
 *
 * @param injector - Gives the `Location`.
 * @param mode - The `closeOnNavigation` of the dialog, as in {@link watchNavigation}.
 * @param dialog - The open state and the `closed` output of the dialog.
 * @returns The function that stops watching.
 * @internal
 */
export function closeOnNavigation(
  injector: Injector,
  mode: boolean | 'pop-state' | 'url-change' | undefined,
  dialog: { readonly open: ModelSignal<boolean>; readonly closed: OutputEmitterRef<DialogChangeDetails> },
): () => void {
  return watchNavigation(injector, mode, () => {
    // The history and the hash can both change in one step: the first one closes the dialog.
    if (!dialog.open()) return;
    dialog.open.set(false);
    dialog.closed.emit({ reason: 'close', event: null });
  });
}
