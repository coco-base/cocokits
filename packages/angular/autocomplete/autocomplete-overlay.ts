import {
  afterNextRender,
  afterRenderEffect,
  inject,
  Injector,
  untracked,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import type { CckDirection, CckOverlayLayer, CckPortal, ZoneBoundary } from '@cocokits/angular-core';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { createPresence } from '@cocokits/cdk/presence';
import type { AutocompleteEvent } from '@cocokits/machines/autocomplete';

/** What {@link createAutocompleteOverlay} reads from the input directive. @internal */
export interface AutocompleteOverlayOptions {
  /** Whether the list is open. */
  readonly isOpen: Signal<boolean>;
  /** Whether the list is in the document: open, or closed with an exit animation still running. */
  readonly mounted: Signal<boolean>;
  /** Tells the directive whether the list is in the document. */
  readonly setMounted: (mounted: boolean) => void;
  /** The input element: it keeps the focus while the list is open. */
  readonly input: HTMLInputElement;
  /** The portal template of the list, once the panel rendered. */
  readonly listbox: Signal<TemplateRef<void> | undefined>;
  /** The list element, once it rendered. */
  readonly content: Signal<HTMLElement | null>;
  /** The element the list lines up with when the input is a field's control. */
  readonly fieldAnchor: Signal<HTMLElement | null>;
  readonly side: Signal<OverlaySide>;
  readonly align: Signal<OverlayAlign>;
  /** Tells the directive the side and align the positioning module settled on. */
  readonly setPlacement: (placement: { side: OverlaySide; align: OverlayAlign } | null) => void;
  /** Applies a machine event; false when it took no effect. */
  readonly send: (event: AutocompleteEvent) => boolean;
  readonly portal: CckPortal;
  readonly zone: ZoneBoundary;
  readonly direction: CckDirection;
  readonly layer: CckOverlayLayer;
  readonly parentLayer: CckOverlayLayer | null;
}

/** What {@link createAutocompleteOverlay} gives back. @internal */
export interface AutocompleteOverlay {
  /** Registers the dismiss layer if it is not registered yet. */
  readonly startDismissLayer: () => void;
  /** Removes the dismiss layer; safe to call when there is none. */
  readonly stopDismissLayer: () => void;
  /** Whether the dismiss layer is registered. */
  readonly hasDismissLayer: () => boolean;
  /** Whether a press outside is being decided: the focus move it causes must not close the list on its own. */
  readonly focusOutHeld: () => boolean;
  /** Stops the presence. */
  readonly destroy: () => void;
}

/**
 * The overlay lifecycle of an Autocomplete: mounting through the presence, attaching the portal, positioning the
 * list and the dismiss layer. Call it in the constructor, in an injection context.
 *
 * @param o - What the directive gives and the services it uses.
 * @returns The controls of the dismiss layer.
 * @internal
 */
export function createAutocompleteOverlay(o: AutocompleteOverlayOptions): AutocompleteOverlay {
  let dismissal: { readonly layer: DismissLayer; readonly stop: () => void } | null = null;
  let focusOutHeld = false;
  const injector = inject(Injector);

  const presence = createPresence({
    getElement: () => o.content(),
    onStateChange: (state) => {
      o.setMounted(state !== 'unmounted');
    },
  });

  const startDismissLayer = (): void => {
    if (dismissal) return;
    const created = o.zone.outside(() =>
      createTriggerDismissLayer({
        trigger: () => o.input,
        inside: () => [o.input, o.fieldAnchor(), o.content()],
        parent: () => o.parentLayer?.current ?? null,
        escape: (intent) =>
          o.zone.inside(() => o.send({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event })),
        // A press outside is a close without a choice: the machine closes and puts the text back.
        press: (intent) =>
          o.zone.inside(() => o.send({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event })),
        holdFocusOut: (held) => {
          o.zone.inside(() => {
            focusOutHeld = held;
          });
        },
      }),
    );
    dismissal = created;
    o.layer.current = created.layer;
  };

  const stopDismissLayer = (): void => {
    const current = dismissal;
    if (!current) return;
    current.stop();
    if (o.layer.current === current.layer) o.layer.current = null;
    dismissal = null;
  };

  // Opening mounts at once; closing waits for the exit animation (read after the closed state rendered).
  afterRenderEffect({
    write: () => {
      const show = o.isOpen() && o.listbox() !== undefined;
      untracked(() => {
        presence.setOpen(show);
      });
    },
  });

  afterRenderEffect({
    write: () => {
      const [mounted, template] = [o.mounted(), o.listbox()];
      untracked(() => {
        if (mounted && template) o.portal.attach(template, undefined, o.input);
        else o.portal.detach();
      });
    },
  });

  afterRenderEffect({
    write: (onCleanup) => {
      const [mounted, content] = [o.mounted(), o.content()];
      if (!mounted || !content) return;
      const [side, align] = [o.side(), o.align()];
      let stop: (() => void) | undefined;
      // The list is registered before its host bindings ran. The module reads the `--side-offset` of the theme
      // class once, so it starts after the list rendered.
      const start = untracked(() =>
        afterNextRender(
          () => {
            stop = o.zone.outside(() =>
              startOverlayPosition({
                getAnchor: () => o.fieldAnchor() ?? o.input,
                getContent: () => content,
                side,
                align,
                getDirection: () => o.direction.dir(),
                onPlacementChange: (placement) => {
                  o.zone.inside(() => {
                    o.setPlacement(placement);
                  });
                },
              }),
            );
          },
          { injector },
        ),
      );
      onCleanup(() => {
        start.destroy();
        stop?.();
        o.setPlacement(null);
      });
    },
  });

  afterRenderEffect({
    write: (onCleanup) => {
      const open = o.isOpen();
      // A layer started before the list rendered must not outlive a close made by the parent.
      if (!open)
        untracked(() => {
          stopDismissLayer();
        });
      if (!open || !o.content()) return;
      untracked(() => {
        startDismissLayer();
        onCleanup(() => {
          stopDismissLayer();
        });
      });
    },
  });

  return {
    startDismissLayer,
    stopDismissLayer,
    hasDismissLayer: () => dismissal !== null,
    focusOutHeld: () => focusOutHeld,
    destroy: () => {
      presence.destroy();
    },
  };
}
