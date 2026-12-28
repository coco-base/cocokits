import { DestroyRef, Directive, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { bindAttrs, injectComponentConfig } from '@cocokits/angular-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import { hasAccessibleName } from '@cocokits/utils';
import { injectCckPopover } from './popover';
import { CCK_POPOVER_CONFIG, type CckPopoverConfig } from './popover-config';

const POPOVER_DEFAULTS: Required<CckPopoverConfig> = { side: 'bottom', align: 'center' };

/**
 * The panel of the popover, a `dialog` that does not block the page, unless the trigger sets `modal`. It shows in the overlay container, not next to the trigger. Name it with `aria-label`, `aria-labelledby` or a `cckPopoverTitle`.
 *
 * The content opens on the preferred side of the trigger, and moves to the other side when there is no room. On open, the focus moves to its first focusable element, or to the content.
 *
 * @example
 * <button type="button" [cckPopoverTriggerFor]="share">Share</button>
 * <ng-template #share>
 *   <cck-popover-content side="top" aria-label="Share this page">Anyone with the link can view it.</cck-popover-content>
 * </ng-template>
 * @cckPart content
 * @cckTemplate input trigger cckPopoverTriggerFor
 * @cckSlot default - The content of the panel. When not set, the panel is empty.
 */
@Directive({
  selector: 'cck-popover-content',
  exportAs: 'cckPopoverContent',
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.aria-modal]': 'props()["aria-modal"]',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-labelledby]': 'ariaLabelledBy() || props()["aria-labelledby"] || null',
    '[attr.aria-describedby]': 'ariaDescribedBy() || props()["aria-describedby"] || null',
    '[attr.data-state]': 'props()["data-state"]',
    '[attr.data-side]': 'props()["data-side"]',
    '[attr.data-align]': 'props()["data-align"]',
    '[attr.side]': 'null',
    '[attr.align]': 'null',
    '[attr.sideoffset]': 'null',
    '[attr.alignoffset]': 'null',
  },
})
export class CckPopoverContent {
  private readonly config = injectComponentConfig('popover', CCK_POPOVER_CONFIG, POPOVER_DEFAULTS);

  /**
   * The side of the trigger where the content prefers to open. `start` and `end` follow the text direction. The content opens on the other side when there is no room.
   * @defaultValue 'bottom'
   * @remarks The Popover config can change the default; it is read once, when the content is created.
   */
  readonly side = input<OverlaySide>(this.config().side);

  /**
   * How the content lines up with the edge of the trigger.
   * @defaultValue 'center'
   * @remarks The Popover config can change the default; it is read once, when the content is created.
   */
  readonly align = input<OverlayAlign>(this.config().align);

  /**
   * The gap between the trigger and the content, in px. When not set, the gap is the `--side-offset` of the theme.
   * @remarks A number is px. The gap is a position, so the author can set it for each popover.
   */
  readonly sideOffset = input<number | undefined>(undefined);

  /**
   * How far, in px, the content moves along the edge of the trigger, away from the aligned edge. It has no effect with `align="center"`. When not set, the content is not moved.
   * @defaultValue 0
   */
  readonly alignOffset = input<number | undefined>(undefined);

  /**
   * The ids of the elements that name the popover, as `aria-labelledby`. When not set, the `cckPopoverTitle` names it.
   * Bind it as `[aria-labelledby]`, not `[attr.aria-labelledby]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The ids of the elements that describe the popover, as `aria-describedby`. When not set, the `cck-popover-description` describes it.
   * Bind it as `[aria-describedby]`, not `[attr.aria-describedby]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  private readonly root = injectCckPopover('Content');
  protected readonly props = computed(() => this.root._parts().content);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const ready = signal(false);
    const registration = {
      element,
      side: this.side,
      align: this.align,
      sideOffset: this.sideOffset,
      alignOffset: this.alignOffset,
      ready,
    };
    this.root._content.set(registration);
    inject(DestroyRef).onDestroy(() => {
      this.root._content.update((current) => (current === registration ? null : current));
    });
    bindAttrs(element, () => this.root._theme().content);
    afterNextRender(() => {
      ready.set(true);
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (!hasAccessibleName(element)) {
        console.warn(
          'CocoKits: a PopoverContent has no accessible name. Add a cckPopoverTitle with text, or an aria-label, or an aria-labelledby that points to an element with text.',
        );
      }
    });
  }
}
