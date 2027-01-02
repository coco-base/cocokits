import {
  DestroyRef,
  Directive,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { closeOnLock } from '@cocokits/angular-core';
import type { OverlayPositionOptions } from '@cocokits/cdk/positioning';
import {
  getMenuSubPlacement,
  transitionMenuSub,
  type MenuEvent,
  type MenuSubTransition,
  type MenuTransition,
} from '@cocokits/machines/menu';
import { CckMenuBase, type MenuChangeDetails, type MenuContentRegistration, type MenuSubHandle } from './menu-base';

/**
 * A submenu: an item of a menu that opens another menu. The sub-trigger applies it, so it makes no element: write `[(open)]` on the `cck-menu-sub-trigger`. It holds the open state of the submenu and links the sub-trigger, the sub-content and the items.
 *
 * Write the sub-content in an `ng-template` and give it to the sub-trigger by reference. The sub-content opens at the bottom end corner of the sub-trigger, a gap away. When there is no room, it opens on the start side, and then above.
 *
 * The submenu opens when the pointer rests on the sub-trigger. It also opens with Enter, Space, a click or the arrow key that points toward the content (Right Arrow, Left Arrow in right-to-left text). It closes when the pointer moves to another item of the parent menu. It also closes with Escape or the arrow key that points back. A press on an item of the submenu closes the whole menu.
 *
 * @example
 * <cck-menu-content>
 *   <cck-menu-item>Rename</cck-menu-item>
 *   <cck-menu-sub-trigger [cckMenuTriggerFor]="share">Share</cck-menu-sub-trigger>
 *   <ng-template #share>
 *     <cck-menu-sub-content>
 *       <cck-menu-item>Email</cck-menu-item>
 *     </cck-menu-sub-content>
 *   </ng-template>
 * </cck-menu-content>
 * @cckPart sub
 * @cckNoElement
 * @cckSlot default - The `ng-template` you give to `cckMenuTriggerFor` of the sub-trigger, with the `cck-menu-sub-content` inside. When not set, the build fails, because the input is required.
 */
@Directive()
export class CckMenuSub extends CckMenuBase implements MenuSubHandle {
  /**
   * Whether the submenu is open. Use `[(open)]` to read and change it.
   * @remarks It holds the value you pass, not the current state. To read the current state, bind `[(open)]`.
   * @remarks It is an `input()` with its own output, not a `model()`. A model reports only when its own value changes. The submenu starts with your `open` at each opening of its menu, and a model would report that.
   * @remarks The sub-trigger, a key, the pointer and the parent menu change the state too. When the menu around it closes, an open submenu closes too and `openChange` emits `false`.
   * @remarks With a fixed `true`, the submenu opens with each opening of its menu. A bound `open` that follows `openChange` keeps it closed.
   * @cckSemantic menu.sub.open
   * @defaultValue false
   */
  readonly open = input(false);

  /**
   * Emits `true` or `false` when the submenu opens or closes itself, and `false` once when the menu around it closes.
   * @remarks It is its own `output()`, not part of a `model()`. A model reports only when its own value changes. The submenu starts with your `open` at each opening of its menu, and a model would report that.
   * @remarks It is not emitted when you change `open` yourself, with one exception. An `open` of `true` while the menu around it closes is answered with one `false`.
   * @cckSemantic menu.sub.openChange
   * @cckParity Emits a `boolean`; it carries no reason.
   */
  readonly openChange = output<boolean>();

  /** Whether the sub-trigger is disabled. @internal */
  _disabled: Signal<boolean> = signal(false);
  /** The menu this submenu belongs to. @internal */
  readonly _parent = inject(CckMenuBase, { skipSelf: true });
  /** The state of the submenu. It follows `open`, and the submenu changes it too. */
  private readonly openState = linkedSignal(() => this.open());
  /** @internal */
  readonly _isOpen = computed(() => this.openState() && this._parent._isOpen());

  protected override readonly isSub = true;
  protected override readonly guarded = false;
  /** Whether the submenu closed itself and nothing was rendered since. */
  private hasJustClosed = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    const parent = this._parent;
    const remove = parent._addSub(this);
    inject(DestroyRef).onDestroy(() => {
      remove();
      this.clearTimer();
    });
    // The submenu cannot outlive its parent: a closed parent is a lock.
    const lock = closeOnLock({
      open: this.openState,
      locked: computed(() => !parent._isOpen()),
      close: (isReported) => {
        this.returnFocus = false;
        this.stopDismissLayer();
        this.openState.set(false);
        if (isReported) this.openChange.emit(false);
      },
    });
    // A parent that left the page creates the submenu again; one that opens again during its exit animation finds it
    // here, and it starts with `open`.
    let hasClosedWithParent = false;
    effect(() => {
      const [isParentOpen] = [parent._isOpen(), this.openState()];
      untracked(() => {
        const hasJustClosed = this.hasJustClosed;
        this.hasJustClosed = false;
        if (isParentOpen) {
          if (hasClosedWithParent) this.openState.set(this.open());
          hasClosedWithParent = false;
          return;
        }
        hasClosedWithParent = true;
        // An item or a press outside closes the submenu just before its parent: that report counts for both.
        if (hasJustClosed) lock.beforeClose();
        this.clearTimer();
      });
    });
  }

  /**
   * The pointer moved over another item of the parent menu: an open submenu closes.
   *
   * @param event - The pointer event.
   * @internal
   */
  _pointerLeft(event: Event): void {
    this.handleSub({ type: 'SUB.PARENT.POINTER_MOVE', event });
  }

  protected setOpen(open: boolean): void {
    if (open === this.openState()) return;
    this.hasJustClosed = !open;
    this.openState.set(open);
    this.openChange.emit(open);
  }

  protected announce(next: MenuTransition, details: MenuChangeDetails): void {
    // An item of the submenu ran: the whole menu closes, and its trigger takes the focus back.
    if (next.open || next.reason !== 'item') return;
    this.returnFocus = false;
    this._parent._itemRanInSub(details.event ?? new Event('item'));
  }

  protected refuses(): boolean {
    return false;
  }

  protected vetoes(): boolean {
    return false;
  }

  protected dismissEvent(reason: 'escape' | 'outside-press' | 'focus-out', event: Event | null): MenuEvent {
    return { type: 'SUB.DISMISS', reason: reason === 'escape' ? 'escape' : 'outside-press', event };
  }

  protected override dismissOn(): readonly ('escape' | 'outside-press')[] {
    return ['escape', 'outside-press'];
  }

  protected override positionOptions(
    trigger: HTMLElement,
    content: MenuContentRegistration,
  ): Partial<OverlayPositionOptions> {
    const sideOffset = content.sideOffset();
    return {
      ...getMenuSubPlacement(trigger.getBoundingClientRect().width, this.direction.dir()),
      ...(sideOffset === undefined ? {} : { sideOffset }),
    };
  }

  protected override handleSub(event: MenuEvent): boolean {
    const next = transitionMenuSub({ open: this._isOpen(), disabled: this._disabled() }, event);
    if (!next) return false;
    this.clearTimer();
    if (next.delay === undefined) {
      this.apply(next);
      return true;
    }
    // The pointer rests on the sub-trigger: the submenu opens after a short delay, and not when it left before.
    this.timer = setTimeout(() => {
      this.timer = null;
      this.apply(next);
    }, next.delay);
    return true;
  }

  /** Writes the open state a submenu transition asks for. */
  private apply(next: MenuSubTransition): void {
    if (next.open === this._isOpen() || (next.open && !this._parent._isOpen())) return;
    this.returnFocus = !next.open && next.focus === 'trigger';
    // A click, a key or a press opens the submenu and focuses an item; the pointer leaves the focus where it is.
    if (next.open) this.initial = next.reason === 'pointer' ? null : (next.initial ?? 'first');
    this.setOpen(next.open);
    if (next.open) this.startDismissLayer();
    else this.stopDismissLayer();
  }

  private clearTimer(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}
