import { ApplicationRef, DestroyRef, DOCUMENT, ErrorHandler, Injectable, NgZone, inject } from '@angular/core';
import type { DismissLayer } from '@cocokits/cdk/dismissal';
import { scheduleFocus } from '@cocokits/cdk/focus';
import { injectZoneBoundary } from './zone-boundary';

/**
 * The dismiss layer of an open overlay. List it in the `providers` of every overlay root (Popover, Dialog,
 * Tooltip, Select) next to `CckPortal`; the root sets `current` while it is open. An overlay declared inside
 * another overlay's content finds the parent's with `inject(CckOverlayLayer, { optional: true, skipSelf: true })`
 * and passes it as `getParent` of its own layer, so a press inside the child is not outside the parent and the child stacks above it.
 *
 * Without a zone, Angular renders in a later task, and a key can come before it. So while the overlay is open, a key
 * first renders what is waiting: the content, and an input such as `disableClose` that the last event changed.
 *
 * @internal
 */
@Injectable()
export class CckOverlayLayer {
  private readonly app = inject(ApplicationRef);
  private readonly errors = inject(ErrorHandler);
  private readonly zone = injectZoneBoundary();
  private readonly view = inject(DOCUMENT).defaultView;
  private layer: DismissLayer | null = null;
  private zoned: boolean | undefined;
  private waitingFocus: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.current = null;
    });
  }

  /** The layer while the overlay is open, else `null`. */
  get current(): DismissLayer | null {
    return this.layer;
  }

  set current(layer: DismissLayer | null) {
    this.layer = layer;
    // On the window: before the layers hear the key.
    this.zone.outside(() => {
      if (layer) this.view?.addEventListener('keydown', this.onKeyDown, true);
      else this.view?.removeEventListener('keydown', this.onKeyDown, true);
    });
  }

  /**
   * Moves the focus into the content in the next frame, or before the next key when that comes first.
   *
   * @param doc - The document of the overlay.
   * @param task - Moves the focus.
   * @returns The cancel function.
   */
  scheduleFocus(doc: Document, task: () => void): () => void {
    const run = (): void => {
      cancel();
      task();
    };
    const cancelFrame = scheduleFocus(doc, run);
    const cancel = (): void => {
      cancelFrame();
      if (this.waitingFocus === run) this.waitingFocus = null;
    };
    this.waitingFocus = run;
    return cancel;
  }

  /**
   * Renders an overlay that has just opened when the listeners of the event are done, not in a later task. So the next
   * key finds the content, and the focus is in it as early as in an app with a zone.
   */
  renderSoon(): void {
    if (this.isZoned()) return;
    queueMicrotask(() => {
      if (this.layer) this.render();
    });
  }

  /** Renders the app now. An error of a template goes to the error handler of the app, as in a render by Angular. */
  private render(): void {
    try {
      this.app.tick();
    } catch (error) {
      this.errors.handleError(error);
    }
  }

  /** Whether a zone renders after each event. The question itself makes it render, so it is asked once. */
  private isZoned(): boolean {
    this.zoned ??= this.zone.inside(() => NgZone.isInAngularZone());
    return this.zoned;
  }

  private readonly onKeyDown = (): void => {
    // A zone has rendered after the last event.
    if (!this.isZoned()) this.render();
    this.waitingFocus?.();
  };
}
