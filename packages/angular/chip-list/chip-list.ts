import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { CckAttrs, checkNameWhenAttached, injectFormParticipation, themeAttrs } from '@cocokits/angular-core';
import { CCK_CHIP_LIST_ITEM, CckChip } from '@cocokits/angular/chip';
import { CckFormControlBase, handleHiddenInputInvalid, hiddenInputEntries } from '@cocokits/angular/form-control';
import { chipAnatomy } from '@cocokits/machines/chip';
import {
  addChipListValue,
  chipListAnatomy,
  getChipListBackspaceTarget,
  getChipListFocusAfterRemove,
  getChipListProps,
  getChipListRemoveKey,
  isChipListAddKey,
  removeChipListValue,
  toggleChipListItem,
  type ChipListChangeReason,
  type ChipListEntry,
  type ChipListFocusTarget,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import type { ValueChangeDetails } from '@cocokits/shared';
import { hasAccessibleName, visuallyHiddenStyleText } from '@cocokits/utils';

export type { ChipListChangeReason, ChipListEntry, ChipListItem, ChipListValue } from '@cocokits/machines/chip-list';

/**
 * The `value`, the `reason` and the `event` of a change. The `valueChangeDetails` output sends them.
 * @typeParam T - The entry type of the list, as in `CckChipList`.
 */
export type ChipListChangeDetails<T extends ChipListEntry = string> = ValueChangeDetails<
  ChipListValue<T>,
  ChipListChangeReason
>;

/**
 * A text box for entering several values. Each value the user types and confirms with Enter becomes a removable chip in front of the text box. Inside a `cck-form-field` it is the control of the field.
 *
 * The value is a list, in the order the entries were added. The list is generic over its entries. With a state of `readonly string[]` the value is `readonly string[]`. With a state of `readonly ChipListItem[]` the entries are `ChipListItem`. The value also holds the texts the user types, so its type is `ChipListValue<T>`. An entry is a text, or a `ChipListItem` with `value`, `removable`, `disabled` and `selected`. A text is a removable chip with no options. An item with `selected` set is selectable: a press on it toggles `selected`. It is a model: use `[(value)]` to read and change it, `[value]` to only set it, or no binding. The list shows one chip for each entry, so it needs no content, and the chips take the size of the list through the theme. An entry you set that has duplicates or empty texts is shown as it is; only what the user types is checked.
 *
 * Enter adds the text, trimmed, unless the list has it already, and keeps the form from submitting. Enter with no text submits the form as usual. With `addOnBlur`, leaving the text box adds the text too. Each remove button and each toggle is a tab stop before the text box. Backspace in an empty text box moves the focus to the last chip. Backspace or Delete on a focused chip removes it, unless it is not removable or is disabled. The focus moves to the previous chip (Delete: the next one), else to the text box. Removing a chip with its button moves the focus to the text box.
 *
 * The chip list works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input for each value, so `FormData`, `required`, `form` and reset work. While `required` and empty, one empty hidden input blocks the submit; the blocked submit moves the focus to the text box. The text box has no `name` of its own.
 *
 * Name the list with the label of its field, `aria-label` or `aria-labelledby`. `id`, `aria-label`, `aria-labelledby`, `aria-describedby` and `placeholder` go to the text box, and every other attribute stays on the root.
 *
 * @typeParam T - The entry type of the list: `string`, or a subtype of `ChipListItem`. It follows the state you bind. When not set, it is `string`.
 *
 * @example
 * <cck-chip-list [(value)]="dishes" placeholder="Add a dish" aria-label="Dishes" />
 * <!-- In the class: readonly dishes = signal(['Pizza']); -->
 * @cckPart root
 * @cckPart input
 */
@Component({
  selector: 'cck-chip-list',
  exportAs: 'cckChipList',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckChip],
  viewProviders: [{ provide: CCK_CHIP_LIST_ITEM, useValue: true }],
  host: {
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '[attr.placeholder]': 'null',
    '[attr.value]': 'null',
    '[attr.addonblur]': 'null',
    '[attr.data-filled]': 'parts().root["data-filled"]',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    @for (entry of items(); track $index) {
      @let chip = parts().chip(entry);
      <cck-chip
        [removable]="chip.removable"
        [disabled]="chip.disabled"
        [selected]="chip.selected"
        (removed)="onRemove($index)"
        (selectedChange)="onToggle($index)"
        (click)="onChipClick($event)"
        (keydown)="onChipKeyDown($event, $index)"
        >{{ chip.value }}</cck-chip
      >
    }
    <input
      #input
      [class]="parts().input.class"
      [cckAttrs]="theme().input"
      [attr.type]="parts().input.type"
      [attr.id]="parts().input.id"
      [attr.autocomplete]="parts().input.autocomplete"
      [attr.placeholder]="parts().input.placeholder"
      [attr.disabled]="parts().input.disabled ? '' : null"
      [attr.readonly]="parts().input.readonly ? '' : null"
      [attr.aria-required]="parts().input['aria-required']"
      [attr.aria-invalid]="parts().input['aria-invalid']"
      [attr.aria-describedby]="parts().input['aria-describedby']"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      [value]="draft()"
      (input)="onInput($event)"
      (keydown)="onKeyDown($event)"
      (blur)="onInputBlur($event)"
    />
    @for (entry of hiddenEntries(); track $index) {
      <input
        type="text"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
        [attr.style]="hiddenStyle"
        [attr.name]="parts().formInput.name"
        [attr.form]="form() ?? null"
        [attr.required]="parts().formInput.required ? '' : null"
        [attr.disabled]="parts().formInput.disabled ? '' : null"
        [attr.value]="entry"
        (invalid)="onInvalid($event)"
      />
    }
  `,
})
export class CckChipList<T extends ChipListEntry = string>
  extends CckFormControlBase
  implements FormValueControl<ChipListValue<T>>
{
  /**
   * The values, in the order they were added. Each one is a chip.
   *
   * When not set, the list is empty.
   *
   * @remarks Changing the value from code never emits `valueChangeDetails`.
   * @example
   * <cck-chip-list [(value)]="dishes" aria-label="Dishes" />
   * <!-- In the class: readonly dishes = signal(['Pizza', 'Salad']); -->
   * @cckSemantic chip-list.value
   * @defaultValue []
   */
  readonly value = model<ChipListValue<T>>([]);

  /**
   * Emits after the user adds or removes a value, toggles a selectable chip, and after a form reset. It sends the new `value`, the `reason` (`'add'`, `'remove'`, `'toggle'` or `'form-reset'`) and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value. An added text that is empty or already in the list changes nothing and emits nothing.
   * @example
   * <cck-chip-list aria-label="Dishes" (valueChangeDetails)="onChange($event.value, $event.reason)" />
   * <!-- In the class: onChange(dishes: readonly string[], reason: ChipListChangeReason) { console.log(dishes, reason); } -->
   * @cckSemantic chip-list.valueChange
   */
  readonly valueChangeDetails = output<ChipListChangeDetails<T>>();

  /**
   * The `name` that `FormData` sends, once for each value. When not set, the name is the path of the bound forms control, or empty without a forms library. Without a name, no hidden input is made.
   * @remarks The text box never has a `name`.
   * @example
   * <form>
   *   <cck-chip-list name="dish" required aria-label="Dishes" />
   *   <button type="submit">Send</button>
   * </form>
   * @cckSemantic chip-list.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the list is outside its form. When not set, the form around the list owns the inputs.
   * @cckSemantic chip-list.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * Whether leaving the text box adds the text as a chip. When not set, only Enter adds it.
   * @cckSemantic chip-list.addOnBlur
   * @defaultValue false
   */
  readonly addOnBlur = input(false, { transform: booleanAttribute });

  /**
   * The text that shows in the text box while it is empty. When not set, the text box shows no text then.
   * @cckSemantic chip-list.placeholder
   * @defaultValue ''
   */
  readonly placeholder = input('');

  /**
   * The `id` of the text box. When not set, the text box gets `<fieldId>-control` inside a form field, or no id outside one.
   * @remarks Inside a form field, the label of the field points at your id.
   * @cckSemantic chip-list.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The accessible name of the text box, as `aria-label`. When not set, name the list with the label of a form field or with `aria-labelledby`.
   * @cckSemantic chip-list.ariaLabel
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the text box, as `aria-labelledby`. When not set, no element names the list through this input.
   * @cckSemantic chip-list.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The ids of the elements that describe the text box, as `aria-describedby`. When not set, the list has no description of its own.
   * @remarks Inside a form field, the field adds the ids of its hints and errors after yours.
   * @cckSemantic chip-list.ariaDescribedBy
   */
  override readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  /** The theme attributes of every part; the root's are applied to the host. */
  protected readonly theme = themeAttrs(chipListAnatomy);

  protected readonly hiddenStyle = visuallyHiddenStyleText;
  protected readonly draft = signal('');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly injector = inject(Injector);
  /** The value as a list: `ngModel` first writes `null` and `undefined` into the model. */
  private readonly items = computed(
    (): ChipListValue<T> => (this.value() as ChipListValue<T> | null | undefined) ?? [],
  );
  private mountValue: ChipListValue<T> = [];
  private chipAction: { readonly kind: 'remove' | 'toggle'; readonly index: number } | null = null;

  /** Whether a submit was blocked because the list is required and empty. The next value change clears it. */
  private readonly blockedSubmit = linkedSignal<unknown, boolean>({ source: this.value, computation: () => false });

  protected readonly participation = injectFormParticipation({
    element: () => this.inputRef().nativeElement,
    getValue: () => this.draft(),
    onReset: (event) => {
      this.draft.set('');
      this.onNativeReset(event);
    },
  });

  protected readonly parts = computed(() => {
    const blocked = this.blockedSubmit();
    return getChipListProps(
      {
        ...this.facts(),
        id: this.id(),
        value: this.items(),
        draft: this.draft(),
        placeholder: this.placeholder(),
        ...(blocked ? { invalid: true, submitted: true } : {}),
      },
      this.fieldContext(),
    );
  });

  protected readonly hiddenEntries = computed(() => hiddenInputEntries(this.parts().formInput, true));

  constructor() {
    super();
    afterNextRender(() => {
      this.mountValue = this.items();
    });
    checkNameWhenAttached(
      () => this.inputRef().nativeElement,
      () => {
        this.warnWithoutName();
      },
    );
    // Runs before the view updates, while the focused remove button is still in the document: the focus goes to the
    // text box when the button goes away (its position is no longer in the value) or the list turns read-only.
    effect(() => {
      const length = this.items().length;
      const { disabled, readOnly } = this.parts().control;
      untracked(() => {
        const remove = '.' + chipAnatomy.classes.remove;
        const active = this.element.ownerDocument.activeElement;
        const position = active?.matches(remove)
          ? Array.from(this.element.querySelectorAll(remove)).indexOf(active)
          : -1;
        if (position >= 0 && !disabled && (readOnly || position >= length)) this.inputRef().nativeElement.focus();
      });
    });
  }

  /** The text box, which takes the focus. */
  /**
   * Moves the focus to the control. Signal Forms calls it to focus the first invalid field.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().focus();
   * @cckSemantic chip-list.focus
   */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the control keeps itself. It does not change the value. Signal Forms calls it when the field resets.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().reset();
   * @cckSemantic chip-list.reset
   */
  override reset(): void {
    super.reset();
  }

  protected controlElement(): HTMLElement {
    return this.inputRef().nativeElement;
  }

  protected restoreMount(event: Event): void {
    const value = this.mountValue;
    this.value.set(value);
    this.valueChangeDetails.emit({ value, reason: 'form-reset', event });
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const last = getChipListBackspaceTarget(event, this.draft(), this.items());
    if (last !== null && !this.parts().chipDisabled) {
      event.preventDefault();
      this.chipStop(last)?.focus();
      return;
    }
    if (this.parts().chipDisabled || !isChipListAddKey(event) || this.draft().trim() === '') return;
    event.preventDefault();
    this.add(event);
  }

  protected onInputBlur(event: FocusEvent): void {
    if (this.addOnBlur() && !this.parts().chipDisabled) this.add(event);
  }

  /** Focus left the list when it goes to nothing or to an element outside it; it stays while it moves inside. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node && this.element.contains(next))) this.onBlur();
  }

  /** The remove button emits `removed` first; the same click then reaches `onChipClick`, which has the event. */
  protected onRemove(index: number): void {
    // The focus moves first: the button is still in the document and the focus never leaves the list.
    this.inputRef().nativeElement.focus();
    this.chipAction = { kind: 'remove', index };
  }

  /** A press on the toggle of a selectable chip emits `selectedChange` first; the same click then reaches `onChipClick`. */
  protected onToggle(index: number): void {
    this.chipAction = { kind: 'toggle', index };
  }

  protected onChipClick(event: Event): void {
    const action = this.chipAction;
    this.chipAction = null;
    if (action === null) return;
    const value = this.items();
    const next =
      action.kind === 'remove' ? removeChipListValue(value, action.index) : toggleChipListItem(value, action.index);
    if (next !== value) this.commit(next, action.kind, event);
  }

  /** Backspace or Delete on a focused chip removes it, and the focus moves to a neighbour or the text box. */
  protected onChipKeyDown(event: KeyboardEvent, index: number): void {
    const key = getChipListRemoveKey(event);
    if (key === null) return;
    const value = this.items();
    const next = removeChipListValue(value, index);
    if (next === value) return;
    event.preventDefault();
    const target = getChipListFocusAfterRemove(value, index, key);
    this.commit(next, 'remove', event);
    this.focusAfterRender(target);
  }

  protected onInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this.inputRef().nativeElement.focus();
    });
    this.blockedSubmit.set(true);
  }

  /** Adds the typed text, if it is new, and clears the text box either way. */
  private add(event: Event): void {
    const value = this.items();
    const next = addChipListValue(value, this.draft());
    this.draft.set('');
    if (next !== value) this.commit(next, 'add', event);
  }

  /** The element of a chip that takes focus: its toggle while it is selectable, else its remove button. */
  private chipStop(index: number): HTMLElement | null {
    const { classes } = chipAnatomy;
    const chip = Array.from(this.element.children)
      .filter((child) => child.classList.contains(classes.root))
      .at(index);
    return (
      chip?.querySelector<HTMLElement>(`button.${classes.contentWrapper}`) ??
      chip?.querySelector<HTMLElement>(`.${classes.remove}`) ??
      null
    );
  }

  /** Focuses a chip, or the text box, once the list has rendered the removal. */
  private focusAfterRender(target: ChipListFocusTarget): void {
    afterNextRender(
      () => {
        const element = target === 'input' ? this.inputRef().nativeElement : this.chipStop(target);
        element?.focus();
      },
      { injector: this.injector },
    );
  }

  private commit(value: ChipListValue<T>, reason: ChipListChangeReason, event: Event | null): void {
    this.value.set(value);
    this.dirtyState.set(true);
    this.valueChangeDetails.emit({ value, reason, event });
  }

  private warnWithoutName(): void {
    if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
    if (hasAccessibleName(this.inputRef().nativeElement)) return;
    const fix = this.field
      ? 'Add a <label cckLabel> with text to the FormField, or an aria-label or an aria-labelledby that points to an element with text.'
      : 'Add an aria-label or an aria-labelledby that points to an element with text.';
    console.warn(`CocoKits: a Chip list${this.field ? ' in a FormField' : ''} has no accessible name. ${fix}`);
  }
}
