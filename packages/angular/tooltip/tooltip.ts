import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  Renderer2,
  ViewContainerRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import {
  CckDirection,
  IdGenerator,
  createOverlayOutlet,
  injectComponentConfig,
  injectZoneBoundary,
  themeAttrs,
} from '@cocokits/angular-core';
import { trackFocusVisible, type FocusVisibleTracker } from '@cocokits/cdk/focus';
import {
  getTooltipProps,
  tooltipAnatomy,
  tooltipIds,
  transitionTooltip,
  type TooltipAlign,
  type TooltipDescription,
  type TooltipEvent,
  type TooltipParts,
  type TooltipSide,
  type TooltipState,
} from '@cocokits/machines/tooltip';
import { type TooltipBubbleContext, type TooltipContentRegistration } from './tooltip-bubble';
import { closeOnAncestorScroll } from './tooltip-scroll';
import { describeTrigger } from './tooltip-description';
import { templateText as templateTextOf } from './tooltip-template-text';
import { bindTooltipHost, type TooltipAuthorIds } from './tooltip-host';
import { CCK_TOOLTIP_CONFIG, TOOLTIP_DEFAULTS } from './tooltip-config';
import { createTooltipOpenState } from './tooltip-open-state';
import { createTooltipOverlay, type TooltipOverlay, type TooltipOrigin } from './tooltip-overlay';

export type { TooltipContentRegistration } from './tooltip-bubble';

const toText = (value: string | number | null | undefined): string => (value == null ? '' : String(value));
const toDelay = (value: unknown): number | undefined => (value == null ? undefined : numberAttribute(value));

/**
 * A short text that shows when the user points at or focuses an element. Put `cckTooltip="Copy link"` on a focusable element. That element is the trigger, and the text describes it.
 *
 * An element with `cckTooltip` that has only an icon needs `aria-label` or `aria-labelledby`.
 *
 * For rich content, put `[cckTooltipTriggerFor]` on the focusable element and give it an `ng-template` with a `cck-tooltip-content`. That trigger applies this root, so write the root's inputs, like `cckTooltipShowDelay`, on the same element. The rich form has no text of its own. The title and the description of the content describe the trigger, or the text of a content with no element.
 *
 * The tooltip opens after `cckTooltipShowDelay` on a mouse or pen hover, and at once on keyboard focus. A touch never opens it. It closes after `cckTooltipHideDelay` when the pointer leaves, and at once on blur, Escape, a press on the trigger or a scroll.
 *
 * @remarks With a text, the trigger is described by a hidden copy of the text, also while the tooltip is closed.
 *
 * To open it from code, bind `[(cckTooltipOpen)]`, or call `show()`, `hide()` and `toggle()`. Both work with both forms.
 *
 * @example
 * <button cckTooltip="Copy link" type="button">Copy</button>
 * @example
 * <button cckTooltip="Copy link" type="button" [(cckTooltipOpen)]="open">Copy</button>
 * <!-- In the class: open = signal(false); -->
 * @example
 * <button type="button" [cckTooltipTriggerFor]="copy">Copy</button>
 * <ng-template #copy>
 *   <cck-tooltip-content side="bottom">
 *     <cck-tooltip-arrow></cck-tooltip-arrow>
 *     <b>Copy</b> the link
 *   </cck-tooltip-content>
 * </ng-template>
 * @example
 * <button type="button" [cckTooltipTriggerFor]="copyLink">Copy</button>
 * <ng-template #copyLink>
 *   <cck-tooltip-content>
 *     <cck-tooltip-title>Copy link</cck-tooltip-title>
 *     <cck-tooltip-description>Copies the address to the clipboard.</cck-tooltip-description>
 *   </cck-tooltip-content>
 * </ng-template>
 * @cckPart root
 * @cckNoElement
 * @cckSlot default - The `ng-template` you give to `cckTooltipTriggerFor` in the rich form, with a `cck-tooltip-content` inside. When not set, the tooltip shows the text of `cckTooltip`.
 */
@Directive({
  selector: '[cckTooltip]',
  exportAs: 'cckTooltip',
})
export class CckTooltip {
  /**
   * The text of the tooltip. Spaces at the start and the end are removed. When not set, the tooltip shows nothing and describes nothing.
   * @remarks Only the one-attribute form has it; in the rich form the title and the description of the content describe the trigger.
   * @cckSemantic tooltip.content.aria-label
   * @cckShortForm
   */
  readonly message = input('', { alias: 'cckTooltip', transform: toText });

  /**
   * Whether the tooltip is shown. Set it to show or hide the tooltip at once. Use `[(cckTooltipOpen)]` to also hear when it opens or closes itself.
   * @remarks It holds the value you pass, not the current state. To read the current state, bind `[(cckTooltipOpen)]`. It is an `input()` with its own output, not a `model()`. A model reports only when its own value changes. After a time in which the tooltip was disabled or empty, it could still hold `true`. It would then not report that the user opens the tooltip.
   * @remarks A tooltip that is disabled or has nothing to show never shows. A shown tooltip then hides and `cckTooltipOpenChange` emits `false` once. It stays hidden after that, also when the value you pass is still `true`. The user shows it again, or your value changes to `false` and then to `true`.
   * @remarks The name has the `cckTooltip` prefix, so the `[(open)]` of a popover or menu trigger on the same element never sets it.
   * @example
   * <button cckTooltip="Copy link" type="button" [(cckTooltipOpen)]="open">Copy</button>
   * @example
   * <button type="button" [cckTooltipTriggerFor]="copy" [(cckTooltipOpen)]="open">Copy</button>
   * <ng-template #copy><cck-tooltip-content>Copy the link</cck-tooltip-content></ng-template>
   * @cckSemantic tooltip.open
   * @defaultValue false
   */
  readonly open = input(false, { alias: 'cckTooltipOpen' });

  /**
   * Emits `true` or `false` when the tooltip opens or closes itself. Hover, focus, Escape, a press, a scroll and a lock do that, and so do `show()`, `hide()` and `toggle()`.
   * @remarks It is its own `output()`, not part of a `model()`. A model reports only when its own value changes. After a time in which the tooltip was disabled or empty, it could still hold `true`. It would then not report that the user opens the tooltip.
   * @remarks It is not emitted when you change `cckTooltipOpen` yourself, with one exception. When you set `cckTooltipOpen` to `true` while the tooltip is disabled or has nothing to show, it is answered with one `false`. The answer comes at the latest when that state ends. A `cckTooltipOpen` of `true` in the first render of such a tooltip is not reported.
   * @cckSemantic tooltip.openChange
   * @cckParity Emits a `boolean`; it carries no reason.
   */
  readonly openChange = output<boolean>({ alias: 'cckTooltipOpenChange' });

  /**
   * How long the tooltip waits to show after a mouse or pen hover, in milliseconds. Keyboard focus shows it at once.
   * @defaultValue 0, from the Tooltip config
   * @cckSemantic tooltip.delay
   * @cckDefaultDiffers The delay belongs to the Tooltip config.
   */
  readonly showDelay = input<number | undefined, unknown>(undefined, {
    alias: 'cckTooltipShowDelay',
    transform: toDelay,
  });

  /**
   * How long the tooltip waits to hide after the pointer leaves, in milliseconds.
   * @remarks While the pointer can move onto the content, the wait is at least 100 milliseconds. So the pointer can cross the gap.
   * @defaultValue 0, from the Tooltip config
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  readonly hideDelay = input<number | undefined, unknown>(undefined, {
    alias: 'cckTooltipHideDelay',
    transform: toDelay,
  });

  /**
   * Whether the tooltip never opens. A disabled tooltip is closed, its content is not rendered and it no longer describes the trigger. A shown tooltip hides at once when it becomes disabled.
   * @defaultValue false
   * @cckSemantic tooltip.disabled
   */
  readonly disabled = input(false, { alias: 'cckTooltipDisabled', transform: booleanAttribute });

  /**
   * The side of the trigger where the tooltip prefers to open. `left` and `right` are the same in a right-to-left app. The tooltip opens on the other side when there is no room, or below or above when `left` and `right` have none.
   * @defaultValue 'top', from the Tooltip config
   * @remarks In the rich form, set `side` on the `cck-tooltip-content`.
   * @cckSemantic none
   * @cckParity Only the one-attribute form has it.
   * @cckShortForm
   */
  readonly side = input<TooltipSide | undefined>(undefined, { alias: 'cckTooltipSide' });

  /**
   * How the tooltip lines up with the edge of the trigger. It moves the popup, not its text.
   * @defaultValue 'center', from the Tooltip config
   * @remarks In the rich form, set `align` on the `cck-tooltip-content`.
   * @cckSemantic none
   * @cckParity Only the one-attribute form has it.
   * @cckShortForm
   */
  readonly align = input<TooltipAlign | undefined>(undefined, { alias: 'cckTooltipAlign' });

  /**
   * Whether a tooltip that the pointer opens shows at the point where the pointer entered the trigger. A tooltip that keyboard focus opens still shows at the trigger.
   * @remarks `show()` without a point also places the tooltip at the trigger.
   * @defaultValue false, from the Tooltip config
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  readonly positionAtOrigin = input<boolean | undefined, unknown>(undefined, {
    alias: 'cckTooltipPositionAtOrigin',
    transform: (value: unknown) => (value == null ? undefined : booleanAttribute(value)),
  });

  /**
   * Whether Escape and a press outside keep the tooltip open. The pointer leaving, a blur, a press on the trigger and a scroll still close it.
   * @remarks Without Escape, a keyboard user cannot hide the tooltip. That fails WCAG 1.4.13, unless the user can hide it another way. The name has the `cckTooltip` prefix, so the `disableClose` of a menu, popover or dialog trigger on the same element never sets it.
   * @defaultValue false
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  readonly disableClose = input(false, { alias: 'cckTooltipDisableClose', transform: booleanAttribute });

  /**
   * The `id` of the trigger. When not set, the trigger gets a generated id. `null` is the same as not set.
   * @remarks In the rich form, set `id` on the `cckTooltipTriggerFor`. A menu, popover or dialog trigger on the same element owns the `id`, so the tooltip then leaves it alone.
   * @cckParity Declared as an input; the directive forwards it to the element.
   * @cckSemantic none
   * @cckShortForm
   */
  readonly id = input<string | null | undefined>(null);

  /**
   * The ids of the elements that describe the trigger. The tooltip adds its own id after them. When not set, only the tooltip describes the trigger.
   * @remarks `null` is the same as not set.
   * @remarks In the rich form, set it on the `cckTooltipTriggerFor`.
   * @cckParity Declared as an input; the directive forwards it to the element.
   * @cckSemantic none
   * @cckShortForm
   */
  readonly ariaDescribedby = input<string | null | undefined>(null, { alias: 'aria-describedby' });

  /** The theme attributes of every part; the parts apply their own record. @internal */
  readonly _theme = themeAttrs(tooltipAnatomy);

  /** @internal */
  readonly _content = signal<TooltipContentRegistration | null>(null);
  /** The template of the rich form; the trigger gives its input. @internal */
  _template: Signal<TemplateRef<unknown> | null> = signal(null);
  /** The `id` and `aria-describedby` the author gave the trigger; the rich trigger gives its own inputs. @internal */
  _authorIds: TooltipAuthorIds = { id: this.id, describedBy: this.ariaDescribedby };
  /** The arrow element a `cck-tooltip-arrow` registered; the content positions it. @internal */
  readonly _arrow = signal<HTMLElement | null>(null);

  /** The element the root sits on: the trigger, in both forms. */
  private readonly trigger = signal(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement).asReadonly();

  private readonly text = computed(() => this.message().trim());
  /** Whether there is something to show: a template, or a message. */
  private readonly hasContent = computed(() => this._template() !== null || this.text() !== '');
  /** Whether the tooltip cannot show now. */
  private readonly locked = computed(() => this.disabled() || !this.hasContent());
  private readonly openState = createTooltipOpenState(
    this.open,
    this.locked,
    this.openChange.emit.bind(this.openChange),
    this.cancel.bind(this),
  );
  private readonly isOpen = this.openState.isOpen;
  /** The state the dismiss layer and the origin follow, so the parent can open and close it. */
  private applied = false;
  /** The point the open tooltip was opened at, when it was opened with one. */
  private readonly origin = signal<TooltipOrigin | null>(null);
  /** The point the next opening uses; set by a pointer entering, a focus or `show()`. */
  private nextOrigin: TooltipOrigin | null = null;
  private readonly description = signal<TooltipDescription>('none');
  private readonly tooltipId = inject(IdGenerator).getId(tooltipAnatomy.classes.root);
  /** The config by the precedence rule: the inputs of this tooltip, the providers, then the built-in defaults. */
  private readonly config = injectComponentConfig('tooltip', CCK_TOOLTIP_CONFIG, TOOLTIP_DEFAULTS, () => ({
    showDelay: this.showDelay(),
    hideDelay: this.hideDelay(),
    positionAtOrigin: this.positionAtOrigin(),
    side: this.side(),
    align: this.align(),
  }));
  private readonly injector = inject(Injector);
  private readonly renderer = inject(Renderer2);
  /** The portal, the layer and the content injector. The tooltip owns them, so another overlay on the trigger keeps its own. */
  private readonly outlet = createOverlayOutlet(CckTooltip, this);
  private readonly direction = inject(CckDirection);
  private readonly zone = injectZoneBoundary();
  private readonly shown = computed(() => this.isOpen() && !this.locked());
  /** The point the content is placed against: only with `positionAtOrigin` and an origin. */
  private readonly anchorPoint = computed(() => (this.config().positionAtOrigin ? this.origin() : null));
  private readonly overlay: TooltipOverlay;
  private focusVisible: FocusVisibleTracker | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  private readonly state = computed<TooltipState>(() => ({
    id: this.tooltipId,
    open: this.isOpen(),
    mounted: this.overlay.mounted(),
    disabled: this.disabled(),
    delay: this.config().showDelay,
    closeDelay: this.config().hideDelay,
    disableHoverableContent: this.config().disableTooltipInteractivity,
    arrowHidden: this.overlay.arrowHidden(),
    description: this.description(),
    side: this.overlay.placement()?.side ?? this._content()?.side(),
    align: this.overlay.placement()?.align ?? this._content()?.align(),
    isFocusVisible: () => this.focusVisible?.isFocusVisible() ?? false,
  }));

  /** The props of the trigger and the content. @internal */
  readonly _parts: Signal<TooltipParts> = computed(() => {
    const parts = getTooltipProps(this.state(), this.send.bind(this));
    const { trigger } = parts;
    // The point of a pointer entering or the lack of one (focus) is the origin of the opening they cause.
    return {
      ...parts,
      trigger: {
        ...trigger,
        onPointerEnter: (event: PointerEvent) => {
          this.nextOrigin = { x: event.clientX, y: event.clientY };
          trigger.onPointerEnter(event);
        },
        onFocus: (event: FocusEvent) => {
          this.nextOrigin = null;
          trigger.onFocus(event);
        },
      },
    };
  });

  private readonly bubbleContext: TooltipBubbleContext = {
    text: this.text,
    props: computed(() => this._parts().content),
    attrs: computed(() => this._theme().content),
    side: computed(() => this.config().side),
    align: computed(() => this.config().align),
    content: this._content,
  };

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.cancel();
      this.overlay.destroy();
    });
    // The content is created next to the trigger, so it is checked with the trigger's view.
    this.outlet.portal.useContainer(inject(ViewContainerRef));
    bindTooltipHost({
      host: this.trigger(),
      parts: this._parts,
      theme: computed(() => this._theme().trigger),
      id: computed(() => this._authorIds.id()),
      describedBy: computed(() => this._authorIds.describedBy()),
    });

    // Nothing is tracked on the server, where nothing can be focused anyway. The document is the trigger's own.
    afterRenderEffect({
      write: (onCleanup) => {
        const tracker = this.zone.outside(() => trackFocusVisible(this.trigger().ownerDocument));
        this.focusVisible = tracker;
        onCleanup(() => {
          tracker.destroy();
          if (this.focusVisible === tracker) this.focusVisible = null;
        });
      },
    });

    // The parent changes the input: it opens and closes the tooltip like a hover that needs no delay.
    effect(() => {
      const open = this.isOpen();
      untracked(() => {
        this.apply(open);
      });
    });

    const hasBubble = computed(() => this._template() === null && this.text() !== '');
    this.overlay = createTooltipOverlay({
      shown: this.shown,
      hasContent: this.hasContent,
      trigger: this.trigger,
      template: computed(() => this._template()),
      hasBubble,
      bubbleContext: this.bubbleContext,
      content: this._content,
      arrow: this._arrow,
      anchorPoint: this.anchorPoint,
      disableClose: this.disableClose,
      send: this.send.bind(this),
      injector: this.injector,
      outlet: this.outlet,
      zone: this.zone,
      direction: this.direction,
    });

    closeOnAncestorScroll({
      active: this.shown,
      trigger: this.trigger,
      onScroll: (event) => {
        this.send({ type: 'ANCESTOR.SCROLL', event });
      },
    });

    const templateText = templateTextOf(
      computed(() => this._template()),
      this.shown,
      this.outlet.injector,
    );
    describeTrigger({
      trigger: this.trigger,
      // The message, else the text of the title and the description in the content template.
      text: computed(() => this.text() || templateText()),
      disabled: this.disabled,
      id: tooltipIds(this.tooltipId).description,
      state: this.description,
    });
  }

  /**
   * Shows the tooltip after `delay`. It does nothing while the tooltip is disabled, empty or shown. It replaces a show or hide that is still waiting.
   *
   * @param delay - How long to wait, in milliseconds. When not set, it waits the show delay.
   * @param origin - The point where the tooltip shows, with `cckTooltipPositionAtOrigin`. When not set, the tooltip shows at the trigger.
   * @example
   * <button cckTooltip="Copy link" #tip="cckTooltip" type="button" (focus)="tip.show(0)">Copy</button>
   * @cckParity Only this framework has this method. `[(cckTooltipOpen)]` binds the same state.
   * @cckSemantic none
   */
  show(delay: number = this.config().showDelay, origin?: TooltipOrigin): void {
    if (this.locked()) return;
    if (this.isOpen() && this.timer === undefined) return;
    this.nextOrigin = origin ?? null;
    this.change(true, delay);
  }

  /**
   * Hides the tooltip after `delay`. It replaces a show or hide that is still waiting.
   *
   * @param delay - How long to wait, in milliseconds. When not set, it waits the hide delay.
   * @example
   * <button cckTooltip="Copy link" #tip="cckTooltip" type="button" (click)="tip.hide(0)">Copy</button>
   * @cckParity Only this framework has this method. `[(cckTooltipOpen)]` binds the same state.
   * @cckSemantic none
   */
  hide(delay: number = this.config().hideDelay): void {
    this.change(false, delay);
  }

  /**
   * Hides the tooltip when it is shown, and shows it when it is hidden.
   *
   * @param origin - The point that `show()` takes, when the tooltip shows.
   * @example
   * <button cckTooltip="Copy link" #tip="cckTooltip" type="button" (click)="tip.toggle()">Copy</button>
   * @cckParity Only this framework has this method. `[(cckTooltipOpen)]` binds the same state.
   * @cckSemantic none
   */
  toggle(origin?: TooltipOrigin): void {
    if (this.isOpen()) this.hide();
    else this.show(undefined, origin);
  }

  private cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Asks the machine what the event does, then applies the change it schedules. */
  private send(event: TooltipEvent): void {
    const next = transitionTooltip(this.state(), event);
    if (!next) return;
    this.cancel();
    if (next.schedule) this.change(next.schedule.open, next.schedule.delay);
  }

  /** Follows the state: the origin and the dismiss layer of an opening, once per change. */
  private apply(open: boolean): void {
    if (this.applied === open) return;
    this.applied = open;
    if (open) {
      this.origin.set(this.nextOrigin);
      this.overlay.startDismissLayer();
    } else this.overlay.stopDismissLayer();
  }

  /** Cancels the pending change, then applies `open` after `delay` milliseconds (at once for `0`). */
  private change(open: boolean, delay: number): void {
    this.cancel();
    const apply = (): void => {
      this.timer = undefined;
      if (this.isOpen() === open || (open && this.locked())) return;
      this.openState.set(open);
      this.apply(open);
    };
    // The delay timer starts outside the zone; only its callback, which writes state, comes back in.
    if (delay > 0) {
      this.timer = this.zone.outside(() =>
        setTimeout(() => {
          this.zone.inside(apply);
        }, delay),
      );
    } else apply();
  }
}

/**
 * Finds the Tooltip root above a part.
 *
 * @param part - The part's name, for the error message.
 * @returns The root.
 * @internal
 */
export function injectCckTooltip(part: string): CckTooltip {
  const root = inject(CckTooltip, { optional: true });
  if (!root)
    throw new Error(`CocoKits: cckTooltip${part} must be placed inside the template of a cckTooltipTriggerFor.`);
  return root;
}
