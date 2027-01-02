import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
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
import { CckAttrs, IdGenerator, injectComponentConfig, injectPartIconName, themeAttrs } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { isFocused, moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  chipAnatomy,
  chipLabels,
  getChipFocusAfterRemove,
  getChipPlace,
  getChipProps,
  type ChipLabels,
  type ChipPlace,
} from '@cocokits/machines/chip';
import { CCK_CHIP_CONFIG, type CckChipConfig } from './chip-config';

/**
 * What a Chip list gives the chips in it, the ones it draws and the ones you write inside it. The list moves the
 * focus after a removal itself, so such a chip does not.
 * @internal
 */
export interface CckChipListLink {
  /** Whether the list disables every chip: the list is disabled or read-only. */
  readonly disabled: Signal<boolean>;
  /** The remove button of a chip was activated; the chip has emitted `removed` already. */
  remove(chip: HTMLElement): void;
  /**
   * The toggle of a selectable chip was pressed; the chip has emitted `selectedChange` already. The new state is given
   * and not flipped, because the parent may have written it to the same entry when the chip emitted it.
   */
  select(chip: HTMLElement, selected: boolean): void;
  /** The selected state of the entry of a chip, or `undefined` when the entry has none. */
  selectedOf(chip: HTMLElement): boolean | undefined;
  /** The focused button of a chip is about to be removed or disabled. The list moves the focus to its text box. */
  readonly takeFocus: () => void;
}

/**
 * Marks the chips that are in a Chip list and gives them the link to it.
 * @internal
 */
export const CCK_CHIP_LIST_ITEM = new InjectionToken<CckChipListLink>('CCK_CHIP_LIST_ITEM');

/**
 * A chip: one short value, such as a tag, a filter or a choice. The content you write inside it is the text of the chip. While `removable`, it also shows a button that asks to remove it.
 *
 * The chip never removes itself. Listen to `removed` and take the chip out of your data. The remove button is named "Remove" and the text of the chip, for example "Remove Pizza". Set `labels` or the Chip config to change the word, or `removeLabel` to replace the whole name. A disabled chip shows no remove button.
 *
 * Set `selected` to make the chip selectable. The content then is a toggle `button` with `aria-pressed`, and a check shows while the chip is selected. Use `[(selected)]` to read and change it. The remove button is a sibling of the toggle, never inside it.
 *
 * A chip that is not in a `cck-chip-list` moves the focus on its own when you remove it while the focus is inside it. The focus goes to the next chip, else the previous chip, with the same parent element. Else it goes to the tabbable element before the chip, else to the one after it. Nothing moves when you keep the chip or when the focus is elsewhere. A `cck-chip-list` keeps its own targets.
 *
 * The remove button draws the icon your theme names in `components.chip.icons.remove`, else the default `close`; the check draws `components.chip.icons.check`, else `check`. Register a theme icon with `provideCckIcons`.
 *
 * @example
 * <cck-chip removable (removed)="remove('Pizza')">Pizza</cck-chip>
 * @cckPart root
 * @cckPart contentWrapper
 * @cckPart check
 * @cckPart remove
 * @cckSlot default - The text of the chip. When not set, the chip is empty.
 */
@Component({
  selector: 'cck-chip',
  exportAs: 'cckChip',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckSvgIcon, NgTemplateOutlet],
  host: {
    '[class]': 'parts().root.class',
    '[attr.id]': 'parts().root.id',
    '[attr.data-disabled]': 'parts().root["data-disabled"]',
    '[attr.removable]': 'null',
    '[attr.disabled]': 'null',
    '[attr.selected]': 'null',
    '[attr.removelabel]': 'null',
    '(focusin)': 'onFocusIn()',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (parts().check; as check) {
      <span
        [class]="check.class"
        [attr.aria-hidden]="check['aria-hidden']"
        [attr.data-state]="check['data-state']"
        [cckAttrs]="theme().check"
      >
        <cck-svg-icon [iconName]="checkIconName()" />
      </span>
    }
    @if (isSelected() === undefined) {
      <span
        [class]="parts().contentWrapper.class"
        [attr.id]="parts().contentWrapper.id"
        [cckAttrs]="theme().contentWrapper"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </span>
    } @else {
      <button
        [class]="parts().contentWrapper.class"
        [attr.id]="parts().contentWrapper.id"
        [attr.type]="parts().contentWrapper.type"
        [attr.aria-pressed]="parts().contentWrapper['aria-pressed']"
        [attr.disabled]="parts().contentWrapper.disabled ? '' : null"
        [attr.data-selected]="parts().contentWrapper['data-selected']"
        [cckAttrs]="theme().contentWrapper"
        (click)="toggle()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </button>
    }
    @if (parts().remove; as remove) {
      <button
        [class]="remove.class"
        [cckAttrs]="theme().remove"
        [attr.id]="remove.id"
        [attr.type]="remove.type"
        [attr.aria-label]="remove['aria-label']"
        [attr.aria-labelledby]="remove['aria-labelledby']"
        (click)="onRemove()"
      >
        <cck-svg-icon [iconName]="removeIconName()" />
      </button>
    }
  `,
})
export class CckChip {
  /**
   * Whether the chip shows the remove button. The button asks to remove the chip; it does not remove it.
   * @cckSemantic chip.removable
   * @defaultValue false
   */
  readonly removable = input(false, { transform: booleanAttribute });

  /**
   * Whether the chip is disabled. A disabled chip shows no remove button and, while selectable, has a disabled toggle.
   *
   * @remarks
   * The root gets `data-disabled`.
   *
   * @cckSemantic chip.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether the chip is selected. A chip is selectable while this is `true` or `false`; with no value it is a plain chip. When not set, the chip has no toggle and no check.
   * @remarks It holds the value you pass, not the current state. To read the current state, bind `[(selected)]`. In a `cck-chip-list`, read the `selected` of the entry.
   * @remarks It is an `input()` with its own output, not a `model()`. A model reports only when its own value changes. After a `cck-chip-list` kept the old state of its entry, it would not report the next press.
   * @remarks Use `[(selected)]` to read and change it. The chip shows a press at once, also when you keep your own value.
   * @remarks In a `cck-chip-list`, the chip shows the `selected` of its entry instead, when the entry has one.
   * @cckSemantic chip.selected
   */
  readonly selected = input<boolean | undefined>(undefined);

  /**
   * Emits the new state after the user presses the toggle of a selectable chip, once per press.
   * @remarks It is its own `output()`, not part of a `model()`. A model reports only when its own value changes. After a `cck-chip-list` kept the old state of its entry, it would not report the next press.
   * @remarks It does not emit when you change `selected`, or when the chip takes the state of its entry in a `cck-chip-list`.
   * @cckSemantic chip.selectedChange
   * @cckParity Emits a `boolean`; it carries no reason.
   */
  readonly selectedChange = output<boolean>();

  /**
   * The accessible name of the remove button, as `aria-label`. When not set, the name is "Remove" and the text of the chip.
   * @cckSemantic chip.removeLabel
   * @defaultValue "Remove <chip text>"
   */
  readonly removeLabel = input<string | undefined>(undefined);

  /**
   * The words the chip shows or announces; give only the ones you change. When not set, the Chip config gives them.
   * @example
   * <cck-chip removable [labels]="{ remove: 'Delete' }">Pizza</cck-chip>
   * @cckSemantic chip.labels
   * @defaultValue `{ remove: 'Remove' }`
   */
  readonly labels = input<Partial<ChipLabels> | undefined>(undefined);

  /**
   * The `id` of the chip. When not set, the chip gets a generated id. The id of the text is `<id>-content`.
   * @cckSemantic chip.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * Emits when the user activates the remove button, with a click or with Enter or Space. It sends no value.
   * @remarks The chip stays until you remove it. A disabled chip never emits. Removing a chip with the focus inside it moves the focus to the next chip, else the previous one, else a tabbable element near it.
   * @example
   * <cck-chip removable (removed)="onRemoved()">Pizza</cck-chip>
   * <!-- In the class: onRemoved() { this.dishes.update((list) => list.filter((dish) => dish !== 'Pizza')); } -->
   * @cckSemantic chip.remove
   */
  readonly removed = output();

  private readonly generatedId = inject(IdGenerator).getId(chipAnatomy.classes.root);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly list = inject(CCK_CHIP_LIST_ITEM, { optional: true });
  private readonly inList = this.list !== null;
  private readonly config = injectComponentConfig<'chip', CckChipConfig & { labels: ChipLabels }>(
    'chip',
    CCK_CHIP_CONFIG,
    { labels: chipLabels },
    () => ({ labels: this.labels() }),
  );
  /** Where the chip sat while the focus was inside it; `null` while the focus is elsewhere. */
  private place: ChipPlace | null = null;

  /** The theme attributes of every part; the root's are applied to the host. */
  protected readonly theme = themeAttrs(chipAnatomy);

  /** The theme's icon when registered, else the default; the remove button shows it always. */
  protected readonly removeIconName = injectPartIconName(chipAnatomy.block, 'remove');

  /** The theme's icon when registered, else the default; the check shows it while the chip is selected. */
  protected readonly checkIconName = injectPartIconName(chipAnatomy.block, 'check');

  /** The state of this chip alone: the last press, or a newer value of the parent. */
  private readonly ownSelected = linkedSignal(() => this.selected());
  /** The state of the entry in the list; `undefined` when there is no list or the entry has no state. */
  private readonly listedSelected = signal<boolean | undefined>(undefined);
  /** The state the chip shows. The list owns it, when its entry has one. */
  protected readonly isSelected = computed(() =>
    this.ownSelected() === undefined ? undefined : (this.listedSelected() ?? this.ownSelected()),
  );

  protected readonly parts = computed(() =>
    getChipProps({
      id: this.id() ?? this.generatedId,
      removable: this.removable(),
      disabled: this.disabled() || (this.list?.disabled() ?? false),
      selected: this.isSelected(),
      removeLabel: this.removeLabel(),
      removeText: this.config().labels.remove,
    }),
  );

  constructor() {
    const { list } = this;
    if (list) {
      // Runs before the view of the chip updates: the button is still there, so the focus never leaves the list.
      // A list that is read-only disables the content button too. When only this chip is disabled, that is a leave.
      effect(() => {
        const locked = list.disabled();
        if (this.parts().remove && !locked) return;
        const buttons = this.element.querySelectorAll(locked ? 'button' : '.' + chipAnatomy.classes.remove);
        if (Array.from(buttons).some(isFocused)) untracked(list.takeFocus);
      });
      // The place in the document tells which entry is the one of this chip, so it is read after the render.
      afterRenderEffect({
        earlyRead: () => {
          this.listedSelected.set(list.selectedOf(this.element));
        },
      });
    }
    // The element may be detached already when this runs (an `@if` view), so the place was recorded before.
    inject(DestroyRef).onDestroy(() => {
      const place = this.place;
      if (place && !this.inList) moveFocusInFrame(getChipFocusAfterRemove(place));
    });
  }

  protected onFocusIn(): void {
    if (this.inList) return;
    this.place = getChipPlace(this.element);
  }

  /**
   * Focus that moves to an element outside the chip ends the tracking. Focus that moves to nothing ends it too, once the
   * task is over: a removal fires `focusout` while the chip is still attached, and the chip is gone by then.
   */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node) {
      if (!this.element.contains(next)) this.place = null;
    } else {
      queueMicrotask(() => {
        if (this.element.isConnected) this.place = null;
      });
    }
  }

  protected onRemove(): void {
    if (this.place) this.place = getChipPlace(this.element);
    this.removed.emit();
    this.list?.remove(this.element);
  }

  /** A press on the toggle of a selectable chip. */
  protected toggle(): void {
    const next = !this.isSelected();
    this.ownSelected.set(next);
    this.selectedChange.emit(next);
    this.list?.select(this.element, next);
  }
}
