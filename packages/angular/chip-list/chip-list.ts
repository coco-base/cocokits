import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  contentChildren,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { CckAttrs, checkNameWhenAttached, injectFormParticipation, themeAttrs } from '@cocokits/angular-core';
import { CCK_AUTOCOMPLETE_HOST, CckAutocompleteTrigger, type CckAutocomplete } from '@cocokits/angular/autocomplete';
import { CCK_CHIP_LIST_ITEM, CckChip, type CckChipListLink } from '@cocokits/angular/chip';
import {
  CckFormControlBase,
  handleHiddenInputInvalid,
  hiddenInputEntries,
  holdsFocus,
  reportRequiredList,
} from '@cocokits/angular/form-control';
import { findFormOwner } from '@cocokits/cdk/form-control';
import {
  addChipListValue,
  chipListAnatomy,
  getChipListFocusAfterRemove,
  getChipListProps,
  getChipListRemoveKey,
  isChipListAddKey,
  isChipListFull,
  isSameChipListValue,
  removeChipListValue,
  splitChipListText,
  type ChipListChangeReason,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { injectChipListConfig, maxOf, optionalBoolean } from './chip-list-config';
import {
  addPieces,
  chipElements,
  chipIndexOf,
  focusAfterRender,
  focusLastChip,
  isTypedDelimiter,
  pastedPieces,
  renderNow,
  selectedEntryOf,
  selectEntry,
  warnWithoutName,
  warnWrittenCount,
  watchChipFocus,
  writtenChipFacts,
} from './chip-list-dom';
import { createChipListSuggestions } from './chip-list-suggestions';
import { createTextBox } from './chip-list-text-box';

export type { ChipListChangeReason, ChipListEntry, ChipListItem, ChipListValue } from '@cocokits/machines/chip-list';

/**
 * The `value`, the `reason` and the `event` of a change. The `valueChangeDetails` output sends them.
 * @typeParam T - The entry type of the list, as in `CckChipList`.
 */
export type ChipListChangeDetails<T extends ChipListEntry = string> = ReasonValueChangeEvent<
  ChipListValue<T>,
  ChipListChangeReason
>;

/**
 * A text box for entering several values. Each value the user types and confirms with Enter becomes a removable chip in front of the text box. Inside a `cck-form-field` it is the control of the field.
 *
 * The value is a list, in the order the entries were added. The list is generic over its entries. With a state of `readonly string[]` the value is `readonly string[]`. With a state of `readonly ChipListItem[]` the entries are `ChipListItem`. The value also holds the texts the user types, so its type is `ChipListValue<T>`. An entry is a text, or a `ChipListItem` with `value`, `removable`, `disabled` and `selected`. A text is a removable chip with no options. An item with `selected` set is selectable: a press on it toggles `selected`. It is a model: use `[(value)]` to read and change it, `[value]` to only set it, or no binding. The list shows one chip for each entry, so it needs no content, and the chips take the size of the list through the theme. To write the chips yourself, put one `cck-chip` inside the list for each value, in the same order, and bind the value. The list then draws no chips. The nth chip is the chip of the nth value. Write `removable` on each chip that shows a remove button. The content of a chip list is chips only. An entry you set that has duplicates or empty texts is shown as it is; only what the user types is checked.
 *
 * Enter adds the text, trimmed, unless the list has it already, and keeps the form from submitting. Enter with no text submits the form as usual. With `addOnBlur`, leaving the text box adds the text too. With a `delimiter`, typing it adds the text before it. With `addOnPaste`, pasted text is split by the `delimiter` into chips. With `max`, the user cannot add more values than that. A full list has no text box until a chip is removed. The focus stays on the list, where Backspace moves it to the last chip. Each remove button and each toggle is a tab stop before the text box. Backspace in an empty text box moves the focus to the last chip. Backspace or Delete on a focused chip removes it, unless it is not removable or is disabled. The focus moves to the previous chip (Delete: the next one), else to the text box. Removing a chip with its button moves the focus to the text box.
 *
 * The chip list works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input for each value, so `FormData`, `required`, `form` and reset work. While `required` and empty, one empty hidden input blocks the submit; the blocked submit moves the focus to the text box. The text box has no `name` of its own.
 *
 * Name the list with the label of its field, `aria-label` or `aria-labelledby`. `id`, `aria-label`, `aria-labelledby`, `aria-describedby` and `placeholder` go to the text box, and every other attribute stays on the root.
 *
 * @typeParam T - The entry type of the list: `string`, or a subtype of `ChipListItem`. It follows the state you bind. When not set, it is `string`.
 * @example
 * <cck-chip-list [(value)]="dishes" placeholder="Add a dish" aria-label="Dishes" />
 * <!-- In the class: readonly dishes = signal(['Pizza']); -->
 * @cckPart root
 * @cckPart input
 * @cckSlot default - The chips you write yourself, one `cck-chip` for each value, in the order of the value. The content of the list is chips only. When not set, the list draws one chip for each value.
 */
@Component({
  selector: 'cck-chip-list',
  exportAs: 'cckChipList',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckChip, CckAutocompleteTrigger],
  providers: [{ provide: CCK_CHIP_LIST_ITEM, useFactory: () => inject(CckChipList)._link }],
  viewProviders: [{ provide: CCK_AUTOCOMPLETE_HOST, useFactory: () => inject(CckChipList)._suggestions.host }],
  host: {
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.id]': 'null',
    '[attr.role]': 'parts().root.role ?? textBox.own.role',
    '[attr.tabindex]': 'parts().root.tabindex ?? textBox.own.tabindex',
    '[attr.aria-label]': 'parts().root["aria-label"]',
    '[attr.aria-labelledby]': 'parts().root["aria-labelledby"]',
    '[attr.aria-describedby]': 'parts().root["aria-describedby"]',
    '[attr.placeholder]': 'null',
    '[attr.value]': 'null',
    '[attr.addonblur]': 'null',
    '[attr.addonpaste]': 'null',
    '[attr.delimiter]': 'null',
    '[attr.max]': 'null',
    '[attr.cckautocomplete]': 'null',
    '[attr.data-filled]': 'parts().root["data-filled"]',
    '(focusin)': 'focused.set(true); chipFocus.focusIn($event)',
    '(focusout)': 'chipFocus.focusOut($event)',
    '(click)': 'onChipClick($event)',
    '(keydown)': 'onChipKeyDown($event)',
  },
  templateUrl: './chip-list.html',
})
export class CckChipList<T extends ChipListEntry = string>
  extends CckFormControlBase
  implements Omit<FormValueControl<ChipListValue<T>>, 'max'>
{
  private readonly config = injectChipListConfig(() => ({
    addOnBlur: this.addOnBlur(),
    addOnPaste: this.addOnPaste(),
    delimiter: this.delimiter(),
    max: this.max(),
  }));
  private readonly limit = computed(() => this.config().max);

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
   * Emits after the user adds or removes a value, toggles a selectable chip, and after a form reset that changes the value. It sends the new `value`, the `reason` (`'add'`, `'remove'`, `'toggle'` or `'form-reset'`) and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value. An added text that is empty or already in the list changes nothing and emits nothing. With `addOnBlur`, a list that you disable while the user types adds the text, and this emits right after the disable.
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
   * The `id` of the form that the hidden inputs and the text box belong to. Use it when the list is outside its form, so the reset and the submit of that form reach the list. When not set, the form around the list owns them.
   * @cckSemantic chip-list.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * Whether leaving the text box adds the text as a chip. When not set, the Chip list config gives the value; without a config only Enter adds it.
   * @cckSemantic chip-list.addOnBlur
   * @defaultValue false
   */
  readonly addOnBlur = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * The text that adds a chip while the user types it, for example `','`. A RegExp such as `/[,;]/` works too. When not set, the Chip list config gives the value; without it only Enter adds a chip.
   * @remarks Only typing splits. Pasted, dropped and composed text stays until the user types the delimiter or presses Enter. An empty string counts as not set.
   * @example
   * <cck-chip-list aria-label="Tags" delimiter="," />
   * @cckSemantic chip-list.delimiter
   * @defaultValue not set
   */
  readonly delimiter = input<string | RegExp | undefined>(undefined);

  /**
   * Whether pasted text is split by the `delimiter` into chips, one for each piece. Line breaks are taken out of each piece. When not set, the Chip list config gives the value; without it the browser pastes the text.
   * @remarks A disabled or read-only list leaves the paste to the browser.
   * @example
   * <cck-chip-list aria-label="Tags" delimiter="," addOnPaste />
   * @cckSemantic chip-list.addOnPaste
   * @defaultValue false
   */
  readonly addOnPaste = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * The largest number of values the user may add. A full list has no text box, and the list itself takes the focus. When not set, the Chip list config gives the value; without it there is no limit.
   * @remarks A value you set from code above `max` is shown as it is. Removing a chip makes room, and the text box comes back with the text it had.
   * @example
   * <cck-chip-list aria-label="Tags" [max]="3" />
   * @cckSemantic chip-list.max
   * @defaultValue not set
   */
  readonly max = input<number | undefined, unknown>(undefined, { transform: maxOf });

  /**
   * The Autocomplete that suggests values while the user types: the template reference of a `cck-autocomplete`. The text box of the list becomes its input. When not set, the list suggests nothing.
   * @remarks A choice adds the option as a chip, or removes it when it is a chip already, and the list stays open. Option values are texts. Enter chooses the highlighted option, else adds the text.
   * @example
   * <cck-chip-list [(value)]="fruits" [cckAutocomplete]="auto" aria-label="Fruits" />
   * <cck-autocomplete #auto="cckAutocomplete">...</cck-autocomplete>
   * @cckSemantic none
   * @cckParity Links the list's text box to an Autocomplete by its template reference.
   */
  readonly cckAutocomplete = input<CckAutocomplete | undefined>(undefined);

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
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('input');
  protected readonly textBox = createTextBox(this.element, this.inputRef, () => this.parts().full);
  private readonly injector = inject(Injector);
  /** The value as a list: `ngModel` first writes `null` and `undefined` into the model. */
  private readonly items = computed(
    (): ChipListValue<T> => (this.value() as ChipListValue<T> | null | undefined) ?? [],
  );
  protected readonly written = contentChildren(CckChip, { descendants: false });
  private mountValue: ChipListValue<T> = [];
  private chipAction: { readonly index: number; readonly selected: boolean | null } | null = null;

  /** Whether a submit was blocked because the list is required and empty. The next value change clears it. */
  private readonly blockedSubmit = linkedSignal<unknown, boolean>({ source: this.value, computation: () => false });

  protected readonly participation = injectFormParticipation({
    getForm: () => findFormOwner(this.element, this.form()),
    onReset: (event) => {
      this.setDraft('');
      this.onNativeReset(event);
    },
  });

  protected readonly parts = computed(() => {
    const blocked = this.blockedSubmit();
    return getChipListProps(
      {
        ...this.facts(),
        id: this.id(),
        form: this.form(),
        value: this.items(),
        draft: this.draft(),
        max: this.limit(),
        ariaLabel: this.ariaLabel(),
        ariaLabelledBy: this.ariaLabelledBy(),
        placeholder: this.placeholder(),
        ...(blocked ? { invalid: true, submitted: true } : {}),
      },
      this.fieldContext(),
    );
  });

  protected readonly hiddenEntries = computed(() => hiddenInputEntries(this.parts().formInput, true));

  /** The glue to the hosted Autocomplete. @internal */
  readonly _suggestions = createChipListSuggestions<T>({
    items: this.items,
    draft: this.draft,
    input: computed(() => this.parts().input),
    anchor: computed(() => this.fieldAnchor() ?? this.element),
    max: this.limit,
    setDraft: this.setDraft.bind(this),
    commit: this.commit.bind(this),
  });

  /** The chips as rendered: the written chips' own facts, else the entries. The keys read these. */
  private readonly rendered = computed((): readonly ChipListEntry[] =>
    this.written().length === 0 ? this.items() : writtenChipFacts(this.written(), this.parts().chipDisabled),
  );

  /** What the chips in the list report to. @internal */
  readonly _link: CckChipListLink = {
    disabled: computed(() => this.parts().chipDisabled),
    remove: this.onChipAction.bind(this),
    select: this.onChipAction.bind(this),
    selectedOf: (chip) => selectedEntryOf(this.element, this.items, this.written, chip),
    takeFocus: () => {
      if (!this.parts().control.disabled) this.textBox.takeFocus();
    },
  };

  /** Ends the visit when the focus left the list. The watch for a disabled control then tells nothing more. */
  protected readonly chipFocus = watchChipFocus(this.element, this._link.takeFocus, () => {
    this.lostFocus.focusOut();
    this.onBlur();
    this.focused.set(holdsFocus(this.element));
  });

  constructor() {
    super();
    reportRequiredList(this.value, this.required);
    afterNextRender(() => {
      this.mountValue = this.items();
    });
    checkNameWhenAttached(
      () => this.element,
      () => {
        warnWithoutName(this.textBox.input() ?? this.element, this.field !== null);
      },
    );
    warnWrittenCount(this.items, this.written);
  }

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

  protected controlElement(): HTMLElement | null {
    return this.textBox.home();
  }

  protected restoreMount(event: Event): void {
    const value = this.mountValue;
    if (isSameChipListValue(this.items(), value)) return;
    this.value.set(value);
    this.valueChangeDetails.emit({ value, reason: 'form-reset', event });
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.draft.set(text);
    const delimiter = this.config().delimiter;
    if (!isTypedDelimiter(event, delimiter) || this.parts().chipDisabled) return;
    if (isChipListFull(this.items(), this.limit())) return;
    const pieces = splitChipListText(text, delimiter);
    const last = pieces.length - 1;
    const next = addPieces(this.items(), pieces.slice(0, last), this.limit());
    this.setDraft(pieces[last] ?? '');
    if (next !== this.items()) this.commit(next, 'add', event);
  }

  /** The browser's paste is replaced by one chip for each piece of the text, when the list can add. */
  protected onPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text/plain');
    if (!this.config().addOnPaste || text === undefined || this.parts().chipDisabled) return;
    if (isChipListFull(this.items(), this.limit())) return;
    event.preventDefault();
    const next = addPieces(this.items(), pastedPieces(text, this.config().delimiter), this.limit());
    if (next !== this.items()) this.commit(next, 'add', event);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    // A chip that was just added may not be there yet.
    if (this.draft() === '') renderNow(this.injector);
    if (this.parts().chipDisabled || focusLastChip(this.element, event, this.draft(), this.rendered())) return;
    if (!isChipListAddKey(event) || this.draft().trim() === '' || this._suggestions.takesEnter(event)) return;
    event.preventDefault();
    this.add(event);
  }

  /** Not `chipDisabled`: a list that lost the focus because it was disabled still adds its text, as after Tab. */
  protected onInputBlur(event: FocusEvent): void {
    if (this.config().addOnBlur && this.parts().control.readOnly !== true) this.add(event);
  }

  /** A button of a chip was used, and the chip emitted its event. The same click then reaches `onChipClick`. */
  private onChipAction(chip: HTMLElement, selected: boolean | null = null): void {
    const index = chipElements(this.element).indexOf(chip);
    if (index < 0) return;
    // The focus moves first: the button is still in the document and the focus never leaves the list.
    if (selected === null) this.textBox.home()?.focus();
    this.chipAction = { index, selected };
  }

  protected onChipClick(event: Event): void {
    const action = this.chipAction;
    this.chipAction = null;
    if (action === null) return;
    const { index, selected } = action;
    const value = this.items();
    const next = selected === null ? removeChipListValue(value, index) : selectEntry(value, index, selected);
    if (next === value) return;
    this.commit(next, selected === null ? 'remove' : 'toggle', event);
    // A full list gets its text box back with the render.
    if (selected !== null || this.textBox.input()) return;
    focusAfterRender(this.injector, this.element, this.textBox.home, 'input');
  }

  /** Backspace or Delete on a focused chip removes it, and the focus moves to a neighbor or the text box. */
  protected onChipKeyDown(event: KeyboardEvent): void {
    if (event.target === this.element) focusLastChip(this.element, event, '', this.rendered());
    const index = chipIndexOf(this.element, event.target);
    const key = getChipListRemoveKey(event);
    if (index < 0 || key === null) return;
    const rendered = this.rendered();
    // Only a chip that shows its remove button, and an entry that allows it, goes.
    if (removeChipListValue(rendered, index) === rendered) return;
    const next = removeChipListValue(this.items(), index);
    if (next === this.items()) return;
    event.preventDefault();
    const target = getChipListFocusAfterRemove(rendered, index, key);
    this.commit(next, 'remove', event);
    focusAfterRender(this.injector, this.element, this.textBox.home, target);
  }

  protected onInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => this.textBox.home()?.focus());
    this.blockedSubmit.set(true);
  }

  private add(event: Event): void {
    const value = this.items();
    if (isChipListFull(value, this.limit())) return;
    const next = addChipListValue(value, this.draft());
    this.setDraft('');
    if (next !== value) this.commit(next, 'add', event);
  }

  /** Sets the text of the text box; the element too, as the signal may not change. */
  private setDraft(text: string): void {
    this.draft.set(text);
    const input = this.textBox.input();
    if (input) input.value = text;
  }

  private commit(value: ChipListValue<T>, reason: ChipListChangeReason, event: Event | null): void {
    this.value.set(value);
    this.dirtyState.set(true);
    this.valueChangeDetails.emit({ value, reason, event });
  }
}
