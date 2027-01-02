import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Directive,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { CckDirection, sortByDomOrderOf, themeAttrs } from '@cocokits/angular-core';
import { trackFocusVisible, type FocusVisibleTracker } from '@cocokits/cdk/focus';
import {
  accordionAnatomy,
  getAccordionProps,
  transitionAccordion,
  type AccordionEvent,
  type AccordionOrientation,
  type AccordionRootProps,
  type AccordionState,
} from '@cocokits/machines/accordion';

/** What the root needs to know about one item. @internal */
export interface CckAccordionItemRegistration {
  /** The item element. */
  readonly _element: HTMLElement;
  /** The id of the item; the ids of its trigger and content derive from it. */
  readonly _id: string;
  /** The key of the item in the open value: its `value`, else its id. */
  readonly _key: Signal<string>;
  /** Whether the item is disabled. */
  readonly disabled: Signal<boolean>;
  /** Whether the item is open, as the accordion or the parent of the item wrote it last. */
  readonly expanded: Signal<boolean>;
  /** Whether the inputs of the item have their first values: before that, nothing it says counts. */
  readonly _ready: Signal<boolean>;
  /** Writes the open state as the component's own change: it emits `expandedChange`, `opened` or `closed`. */
  _commit(open: boolean): void;
  /** Writes the open state for the parent: it emits `expandedChange` but not `opened` or `closed`. */
  _write(open: boolean): void;
  /** Moves focus to the trigger of the item. */
  _focusTrigger(): void;
}

/**
 * A stack of sections that open and close. You write one `cck-accordion-item` for each section. Each item makes its own heading, button and content.
 *
 * One item is open at a time. The open item stays open when you press it again, unless you set `collapsible`. With `multi`, each item opens and closes on its own.
 *
 * Use `[(value)]` to read and write the open items. It lists the `value` of every open item and follows the `[(expanded)]` of each item.
 *
 * With `orientation="horizontal"`, Left Arrow and Right Arrow move the focus between the buttons. The text direction of `CckDirection` flips them.
 *
 * Down Arrow, Up Arrow, Home and End move the focus between the enabled buttons. The items of a nested accordion belong to the nearest accordion.
 *
 * @example
 * <cck-accordion multi>
 *   <cck-accordion-item label="Shipping" [(expanded)]="shippingOpen">Orders leave in two days.</cck-accordion-item>
 *   <cck-accordion-item>
 *     <ng-template cckAccordionLabel><b>Returns</b> policy</ng-template>
 *     Send it back within 30 days.
 *   </cck-accordion-item>
 * </cck-accordion>
 * @cckPart root
 * @cckSlot default - The `cck-accordion-item` sections. When not set, the accordion is empty.
 */
@Directive({
  selector: 'cck-accordion',
  exportAs: 'cckAccordion',
  host: {
    '[class]': 'rootProps().class',
    '[attr.data-orientation]': 'rootProps()["data-orientation"]',
    '[attr.data-disabled]': 'rootProps()["data-disabled"] ?? null',
    '[attr.data-multiple]': 'rootProps()["data-multiple"] ?? null',
    '[attr.multi]': 'null',
    '[attr.collapsible]': 'null',
    '[attr.disabled]': 'null',
    '[attr.orientation]': 'null',
    '[attr.value]': 'null',
  },
})
export class CckAccordion {
  /**
   * Whether several items can be open at the same time. When not set, opening an item closes the open item.
   * @defaultValue false
   * @cckSemantic none
   * @cckParity Lets several items stay open at once; each item keeps its own open state.
   */
  readonly multi = input(false, { transform: booleanAttribute });

  /**
   * Whether the open item can be closed by pressing it again in single mode. Without it the open trigger is `aria-disabled`. It has no effect with `multi`.
   * @defaultValue false
   * @cckSemantic accordion.collapsible
   */
  readonly collapsible = input(false, { transform: booleanAttribute });

  /**
   * Whether every item is disabled. A disabled accordion keeps its items closed or open as they are.
   * @defaultValue false
   * @cckSemantic accordion.disabled
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The direction the buttons are laid out in. It decides the arrow keys: Up Arrow and Down Arrow when vertical, Left Arrow and Right Arrow when horizontal.
   * @defaultValue 'vertical'
   * @cckSemantic accordion.orientation
   */
  readonly orientation = input<AccordionOrientation>('vertical');

  /**
   * The `value` of every open item. Use `[(value)]` to read and change it. An item without a `value` has a generated one, so it cannot be written from here.
   * @remarks Each item has its own `[(expanded)]`, and the two stay in step. An item that you add later opens when its `value` is in the list. In single mode only one item is open. `valueChange` emits when the user or a method opens or closes an item, and when you change the `expanded` of an item after the first render. It never emits for a list that you write, or at the start.
   * @defaultValue []
   * @cckSemantic accordion.value
   */
  readonly value = model<readonly string[]>([]);

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(accordionAnatomy);

  private readonly registry = signal<ReadonlySet<CckAccordionItemRegistration>>(new Set());

  /** The items in document order. */
  protected readonly ordered = linkedSignal<
    ReadonlySet<CckAccordionItemRegistration>,
    readonly CckAccordionItemRegistration[]
  >({
    source: this.registry,
    computation: (items) => sortByDomOrderOf([...items], (item) => item._element),
  });

  /** The id of the item whose trigger has keyboard focus visible. @internal */
  readonly _focusVisibleKey = signal<string | undefined>(undefined);

  private readonly doc = inject(DOCUMENT);
  private readonly direction = inject(CckDirection);
  private focusTracker: FocusVisibleTracker | undefined;

  /** The keys of the open items, also of items that are not there. It is `value` and the items that start open. */
  private readonly openList = linkedSignal(() => this.value());

  /** The items whose start state is in `openList`. */
  private readonly known = signal<ReadonlySet<CckAccordionItemRegistration>>(new Set());

  /** What the accordion last saw or wrote as `expanded` of an item: another value was written by its parent. */
  private readonly lastExpanded = new WeakMap<CckAccordionItemRegistration, boolean>();

  /** The `value` the items were last compared with. */
  private lastValue: readonly string[] | undefined;

  /**
   * The keys of the open items, in document order. In single mode only one is open: a new item that starts open, else
   * the last in document order.
   * @internal
   */
  readonly _openKeys = computed<readonly string[]>(() => {
    const list = new Set(this.openList());
    const known = this.known();
    const items = this.ordered();
    const starting = items.filter((item) => !known.has(item) && item.expanded());
    const open = items.filter((item) => list.has(item._key()) || starting.includes(item)).map((item) => item._key());
    if (this.multi() || open.length < 2) return open;
    const start = starting.at(-1);
    return start ? [start._key()] : open.slice(-1);
  });

  /** The machine state of the accordion. @internal */
  readonly _state = computed<AccordionState>(() => ({
    items: this.ordered().map((item) => ({ key: item._key(), disabled: item.disabled() })),
    value: this._openKeys(),
    type: this.multi() ? 'multiple' : 'single',
    collapsible: this.collapsible(),
    disabled: this.disabled(),
    orientation: this.orientation(),
    dir: this.direction.dir(),
    focusVisibleKey: this._focusVisibleKey(),
  }));

  /** The props of the root part. */
  protected readonly rootProps = computed<AccordionRootProps>(() => getAccordionProps(this._state()));

  constructor() {
    // The order of the items: a keyed reorder changes no signal the root tracks.
    afterEveryRender({
      read: () => {
        const current = untracked(this.ordered);
        const sorted = sortByDomOrderOf(current, (item) => item._element);
        if (sorted.some((item, index) => item !== current[index])) this.ordered.set(sorted);
      },
    });

    afterNextRender(() => {
      this.focusTracker = trackFocusVisible(this.doc);
    });

    // Brings `value` and the `expanded` of each item in step after a parent wrote one of them.
    effect(() => {
      this.value();
      this._openKeys();
      for (const item of this.ordered()) if (item._ready()) item.expanded();
      untracked(() => {
        this.sync();
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.focusTracker?.destroy();
    });
  }

  /**
   * Opens every item that is not disabled. It does nothing without `multi`.
   *
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   * @example
   * <cck-accordion multi #accordion="cckAccordion">
   *   <cck-accordion-item label="Shipping">Orders leave in two days.</cck-accordion-item>
   * </cck-accordion>
   * <button type="button" (click)="accordion.openAll()">Open all</button>
   */
  openAll(): void {
    if (!this.multi()) return;
    for (const item of this.ordered()) this._send({ type: 'ITEM.OPEN', key: item._key() });
  }

  /**
   * Closes every item that is not disabled.
   * @example
   * <cck-accordion #accordion="cckAccordion">
   *   <cck-accordion-item label="Shipping">Orders leave in two days.</cck-accordion-item>
   * </cck-accordion>
   * <button type="button" (click)="accordion.closeAll()">Close all</button>
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  closeAll(): void {
    for (const item of this.ordered()) this._send({ type: 'ITEM.CLOSE', key: item._key() });
  }

  /**
   * Registers an item.
   *
   * @param item - The item.
   * @returns The function that unregisters it.
   * @internal
   */
  _register(item: CckAccordionItemRegistration): () => void {
    this.registry.update((items) => new Set(items).add(item));
    return () => {
      this.registry.update((items) => {
        const next = new Set(items);
        next.delete(item);
        return next;
      });
      // A generated key never comes back.
      if (item._key() === item._id) this.openList.update((keys) => keys.filter((key) => key !== item._id));
    };
  }

  /**
   * Runs an event through the machine and applies the result: the new open items and the trigger to focus.
   *
   * @param event - The event an item sent.
   * @internal
   */
  _send(event: AccordionEvent): void {
    const result = transitionAccordion(this._state(), event);
    if (result.value !== undefined) {
      this.report(result.value);
      // Read again for each item: a handler of the change can change the items too.
      for (const item of this.ordered()) this.follow(item, true);
    }
    if (result.focus !== undefined) this._focusTrigger(result.focus);
  }

  /** Writes the open items to `value` and reports them, in document order; with `multi` the keys of absent items stay. */
  private report(open: readonly string[]): void {
    const keys = this.ordered().map((item) => item._key());
    const absent = this.multi() ? this.openList().filter((key) => !keys.includes(key)) : [];
    const next = [...keys.filter((key) => open.includes(key)), ...absent];
    this.lastValue = next;
    this.value.set(next);
  }

  /** Writes the open state to an item that has another one; `isOwn` when the accordion itself changed it. */
  private follow(item: CckAccordionItemRegistration, isOwn: boolean): void {
    const open = this._openKeys().includes(item._key());
    this.lastExpanded.set(item, open);
    if (item.expanded() === open) return;
    if (isOwn) item._commit(open);
    else item._write(open);
  }

  /** Takes over what a parent wrote: another `value` wins, else the items whose `expanded` it changed. */
  private sync(): void {
    const items = this.ordered().filter((item) => item._ready());
    const known = this.known();
    const hasNewValue = this.value() !== this.lastValue;
    this.lastValue = this.value();
    const written = hasNewValue
      ? []
      : items.filter((item) => known.has(item) && item.expanded() !== this.lastExpanded.get(item));
    const added = items.filter((item) => !known.has(item));
    const isStart = known.size === 0;
    const isOpenedByItem = written.concat(added).some((item) => item.expanded());

    const open = this._openKeys();
    if (added.length > 0 || items.length !== known.size) {
      // The start state of an item is no change, so it is not reported.
      const keys = items.map((item) => item._key());
      const absent = this.openList().filter((key) => !keys.includes(key));
      this.openList.set([...open, ...absent]);
      this.known.set(new Set(items));
    }
    if (written.length > 0) {
      const opened = written.filter((item) => item.expanded()).map((item) => item._key());
      const closed = new Set(written.filter((item) => !item.expanded()).map((item) => item._key()));
      const kept = open.filter((key) => !closed.has(key));
      if (this.multi()) this.report([...kept, ...opened]);
      else this.report(opened.length > 0 ? opened.slice(-1) : kept);
    }
    for (const item of items) {
      // The accordion closes the open item of single mode when the parent opens another one.
      const isOwn =
        !isStart && !hasNewValue && isOpenedByItem && this.lastExpanded.get(item) === true && !written.includes(item);
      this.follow(item, isOwn);
    }
  }

  /**
   * Finds the trigger that takes focus when an item closes while focus is inside its content.
   *
   * @param key - The id of the closing item.
   * @returns The id of the trigger to focus, or `undefined` when no trigger can take focus.
   * @internal
   */
  _focusTargetOnClose(key: string): string | undefined {
    return transitionAccordion(
      { ...this._state(), value: [key], focusInContent: key },
      { type: 'VALUE.SYNC', value: [] },
    ).focus;
  }

  /**
   * Moves focus to the trigger of an item.
   *
   * @param key - The id of the item.
   * @internal
   */
  _focusTrigger(key: string): void {
    this.ordered()
      .find((item) => item._key() === key)
      ?._focusTrigger();
  }

  /**
   * Marks the trigger as keyboard-focused when the last input was the keyboard.
   *
   * @param key - The id of the item whose trigger received focus.
   * @internal
   */
  _onTriggerFocus(key: string): void {
    this._focusVisibleKey.set(this.focusTracker?.isFocusVisible() ? key : undefined);
  }
}

/**
 * Finds the accordion an item sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The accordion.
 * @internal
 */
export function injectCckAccordion(part: string): CckAccordion {
  const root = inject(CckAccordion, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-accordion>.`);
  return root;
}
