import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { CckAttrs, IdGenerator, injectPartIconName, themeAttrs } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import {
  chipAnatomy,
  getChipFocusAfterRemove,
  getChipPlace,
  getChipProps,
  type ChipPlace,
} from '@cocokits/machines/chip';

/**
 * Marks the chips that a Chip List renders. The list moves the focus after a removal itself, so such a chip does not.
 * @internal
 */
export const CCK_CHIP_LIST_ITEM = new InjectionToken<true>('CCK_CHIP_LIST_ITEM');

/**
 * A chip: one short value, such as a tag, a filter or a choice. The content you write inside it is the text of the chip. While `removable`, it also shows a button that asks to remove it.
 *
 * The chip never removes itself. Listen to `removed` and take the chip out of your data. The remove button is named "Remove" and the text of the chip, for example "Remove Pizza". Set `removeLabel` to replace the whole name. A disabled chip shows no remove button.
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
    @if (selected() === undefined) {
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
   * @remarks Use `[(selected)]` to read and change it. A press on the toggle changes it and emits `selectedChange`.
   * @cckSemantic chip.selected
   */
  readonly selected = model<boolean | undefined>(undefined);

  /**
   * The accessible name of the remove button, as `aria-label`. When not set, the name is "Remove" and the text of the chip.
   * @cckSemantic chip.removeLabel
   * @defaultValue "Remove <chip text>"
   */
  readonly removeLabel = input<string | undefined>(undefined);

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
  private readonly inList = inject(CCK_CHIP_LIST_ITEM, { optional: true }) !== null;
  /** Where the chip sat while the focus was inside it; `null` while the focus is elsewhere. */
  private place: ChipPlace | null = null;

  /** The theme attributes of every part; the root's are applied to the host. */
  protected readonly theme = themeAttrs(chipAnatomy);

  /** The theme's icon when registered, else the default; the remove button shows it always. */
  protected readonly removeIconName = injectPartIconName(chipAnatomy.block, 'remove');

  /** The theme's icon when registered, else the default; the check shows it while the chip is selected. */
  protected readonly checkIconName = injectPartIconName(chipAnatomy.block, 'check');

  protected readonly parts = computed(() =>
    getChipProps({
      id: this.id() ?? this.generatedId,
      removable: this.removable(),
      disabled: this.disabled(),
      selected: this.selected(),
      removeLabel: this.removeLabel(),
    }),
  );

  constructor() {
    // The element may be detached already when this runs (an `@if` view), so the place was recorded before.
    inject(DestroyRef).onDestroy(() => {
      const place = this.place;
      if (place && !this.inList) getChipFocusAfterRemove(place)?.focus();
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
  }

  /** A press on the toggle of a selectable chip. */
  protected toggle(): void {
    this.selected.set(!this.selected());
  }
}
