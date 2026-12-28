import {
  afterNextRender,
  afterRenderEffect,
  inject,
  Injector,
  untracked,
  type ElementRef,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import type { CckDirection, CckOverlayLayer, CckPortal, ZoneBoundary } from '@cocokits/angular-core';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { createPresence } from '@cocokits/cdk/presence';
import type { TimePickerEvent } from '@cocokits/machines/time-picker';

/** What {@link createTimePickerOverlay} reads from the Time picker. @internal */
export interface TimePickerOverlayOptions {
  /** Whether the list is open. */
  readonly isOpen: Signal<boolean>;
  /** Whether the list is in the document: open, or closed with an exit animation still running. */
  readonly mounted: Signal<boolean>;
  /** Tells the picker whether the list is in the document. */
  readonly setMounted: (mounted: boolean) => void;
  /** The trigger button: it keeps the focus while the list is open. */
  readonly trigger: Signal<ElementRef<HTMLButtonElement> | undefined>;
  /** The picker's own element, and the box of a Form field around it: a press on them does not dismiss. */
  readonly root: HTMLElement;
  readonly fieldAnchor: Signal<HTMLElement | null>;
  /** The portal template of the list. */
  readonly listbox: Signal<TemplateRef<void> | undefined>;
  /** The list element, once it rendered. */
  readonly content: Signal<HTMLElement | null>;
  readonly side: Signal<OverlaySide>;
  readonly align: Signal<OverlayAlign>;
  /** Tells the picker the side and align the positioning module settled on. */
  readonly setPlacement: (placement: { side: OverlaySide; align: OverlayAlign } | null) => void;
  /** Applies a machine event; false when it took no effect or was refused, so that the layers below stay open. */
  readonly send: (event: TimePickerEvent) => boolean;
  readonly portal: CckPortal;
  readonly zone: ZoneBoundary;
  readonly direction: CckDirection;
  readonly layer: CckOverlayLayer;
  readonly parentLayer: CckOverlayLayer | null;
}

/** What {@link createTimePickerOverlay} gives back. @internal */
export interface TimePickerOverlay {
  /** Registers the dismiss layer if it is not registered yet, so an Escape before the list rendered closes it. */
  readonly startDismissLayer: () => void;
  /** Removes the dismiss layer; safe to call when there is none. */
  readonly stopDismissLayer: () => void;
  /** Whether a press outside is being decided: a blur must not close the list meanwhile. */
  readonly focusOutHeld: () => boolean;
  /** Stops the presence. */
  readonly destroy: () => void;
}

/**
 * The overlay lifecycle of a Time picker: mounting through the presence, attaching the portal, positioning the
 * list under the Form field box or the root, and the dismiss layer. Call it in the constructor.
 *
 * @param o - What the picker gives and the services it uses.
 * @returns The controls of the dismiss layer.
 * @internal
 */
export function createTimePickerOverlay(o: TimePickerOverlayOptions): TimePickerOverlay {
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
    if (dismissal || !o.trigger()) return;
    const created = o.zone.outside(() =>
      createTriggerDismissLayer({
        trigger: () => o.trigger()?.nativeElement ?? null,
        inside: () => [o.root, o.fieldAnchor(), o.content()],
        parent: () => o.parentLayer?.current ?? null,
        escape: (intent) =>
          o.zone.inside(() => o.send({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event })),
        press: (intent) =>
          o.zone.inside(() => o.send({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event })),
        holdFocusOut: (held) => {
          focusOutHeld = held;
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
      const show = o.isOpen() && o.listbox() !== undefined && o.trigger() !== undefined;
      untracked(() => {
        presence.setOpen(show);
      });
    },
  });

  afterRenderEffect({
    write: () => {
      const [mounted, template, trigger] = [o.mounted(), o.listbox(), o.trigger()?.nativeElement];
      untracked(() => {
        if (mounted && template && trigger) o.portal.attach(template, undefined, trigger);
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
      // The module reads the `--side-offset` of the theme class once, so it starts after the list rendered.
      const start = untracked(() =>
        afterNextRender(
          () => {
            stop = o.zone.outside(() =>
              startOverlayPosition({
                getAnchor: () => o.fieldAnchor() ?? o.root,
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
      if (!open)
        untracked(() => {
          stopDismissLayer();
        });
      if (!open || !o.trigger() || !o.content()) return;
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
    focusOutHeld: () => focusOutHeld,
    destroy: () => {
      presence.destroy();
    },
  };
}
