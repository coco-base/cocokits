import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { ChipListEntry, ChipListItem, ChipListValue } from '@cocokits/machines/chip-list';

export type { ChipListEntry, ChipListItem, ChipListValue };

/**
 * A text box for entering several values. Each value the user confirms with Enter becomes a removable chip in front
 * of the text box. Bind the values with `v-model`.
 *
 * Each entry of the list is a string, or a `ChipListItem` object with options for its chip: `removable` (default
 * `true`), `disabled` and `selected`. An item with `selected` set is a selectable chip, and a press on it flips
 * `selected` in a new list. The chips take the size of the list through the theme.
 *
 * @remarks Enter adds the trimmed text as a string, clears the text box and keeps the form from submitting. A text
 * that is already in the list is not added twice. Enter on an empty text box does nothing, so the form submits as
 * usual. Tab reaches each remove button or toggle, then the text box. A remove button removes the chip and moves the
 * focus to the text box. Backspace in an empty text box moves the focus to the last chip. Backspace or Delete on a
 * focused chip removes it. The focus goes to the previous chip (Delete: the next one), else to the text box.
 *
 * Inside a FormField the text box is the control of the field: the Label names it, and the hints and errors describe
 * it. Outside a FormField, give the list `aria-label` or `aria-labelledby`; they go to the text box, as do `id`,
 * `aria-describedby` and `placeholder`. Every other attribute stays on the root.
 *
 * With `name`, the form submits one entry per chip, and `form` ties the entries to another form. A reset of the form
 * restores `defaultValue`. `required` blocks a submit while the list is empty, and the text box carries
 * `aria-required`. The text box itself never has a name.
 *
 * To suggest values while the user types, stand the list inside an `AutocompleteRoot`, outside the `FormField`. Put an
 * `AutocompleteContent` with the options beside the list. The text box of the list becomes the input of the
 * Autocomplete. The list keeps the value, the text, the field and the form, so bind them on the list, not on the Root.
 * The Root then always behaves as `multiple`, stays open after a choice, and keeps the typed text when it closes. Enter
 * chooses the highlighted option, else adds the text. A choice of an option that is a chip already removes it.
 *
 * The list draws one chip per value itself. To write the chips yourself, put one `Chip` per value in the default
 * slot, in the order of `v-model`, and bind `v-model`. The list finds the value of a chip by its position. Each chip
 * says for itself whether it is `removable` or `disabled`. `delimiter` makes a typed separator add a chip. `addOnPaste`
 * splits pasted text into chips. `max` limits the values the user can add. A full list has no text
 * box until a chip is removed.
 *
 * @typeParam T - The type of the entries you give: `string`, or `ChipListItem` or a type that extends it. Vue takes it
 * from the state you bind. The value also holds the texts the user types, as strings. When not set, it is `string`.
 *
 * @example
 * <ChipList v-model="toppings" name="toppings" aria-label="Toppings" />
 *
 * @cckPart root
 * @cckPart input
 */
export interface ChipListProps<T extends ChipListEntry = string> {
  /**
   * The `id` of the text box. When not set, the text box has no id outside a FormField and `<fieldId>-control`
   * inside one. The Label of the field follows the id you set.
   */
  readonly id?: string | undefined;
  /**
   * The ids of the elements that describe the text box. Inside a FormField, the ids of its hints and then of its
   * errors come after them. When not set, only the hints and errors of the field describe the text box.
   *
   * @cckSemantic *.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
  /**
   * The `aria-label` of the text box, for a list with no Label. When not set, the Label of the field or
   * `ariaLabelledby` names it.
   *
   * @cckSemantic *.ariaLabel
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The ids of the elements that name the text box. It is the `aria-labelledby` of the text box. When not set, the
   * Label of the field or `ariaLabel` names it.
   *
   * @cckSemantic *.ariaLabelledBy
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * The text shown in the text box while it is empty. It is the `placeholder` of the text box.
   *
   * @defaultValue ''
   */
  readonly placeholder?: string | undefined;
  /**
   * The name under which the form submits the values: one entry per chip. The text box never has a name. When not
   * set, the form does not submit the list.
   *
   * @cckSemantic chip-list.name
   * @cckParity A native attribute of the hidden inputs that carry the values.
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The id of the form the entries belong to, when it is not the form around the list. The text box carries it too,
   * so the form's reset and submit reach the list. When not set, the entries belong to the form around the list.
   *
   * @cckSemantic chip-list.form
   * @cckParity A native attribute of the hidden inputs that carry the values.
   */
  readonly form?: string | undefined;
  /**
   * Whether leaving the text box adds the text as a chip, as Enter does.
   *
   * @remarks A full list (see `max`) adds nothing and has no text box.
   *
   * @cckSemantic chip-list.addOnBlur
   * @defaultValue false
   */
  readonly addOnBlur?: boolean | undefined;
  /**
   * The text or pattern that makes typed text a chip. When the user types it, the text before it becomes a chip, and
   * the text after the last one stays in the text box. When not set, only Enter (and `addOnBlur`) adds.
   *
   * @remarks Only typing splits. A pasted text that holds the delimiter stays until the user types it or presses
   * Enter. With a RegExp, any match counts. An empty string counts as not set. The text after the last delimiter stays.
   *
   * @example
   * <ChipList v-model="tags" delimiter="," aria-label="Tags" />
   *
   * @cckSemantic chip-list.delimiter
   * @defaultValue not set
   */
  readonly delimiter?: string | RegExp | undefined;
  /**
   * Whether a paste into the text box is split into chips by the `delimiter` (with none, the whole text is one chip).
   * The text already in the box stays. The list reports one change for a paste.
   *
   * @remarks A disabled or read-only list leaves the paste to the browser. Line breaks are taken out of each
   * piece, as a text box does.
   *
   * @example
   * <ChipList v-model="tags" delimiter="," add-on-paste aria-label="Tags" />
   *
   * @cckSemantic chip-list.addOnPaste
   * @defaultValue false
   */
  readonly addOnPaste?: boolean | undefined;
  /**
   * The largest number of values the user can add. When not set, there is no limit.
   *
   * @remarks A full list has no text box, and the list itself holds the focus then. Backspace on it moves the focus to the last
   * chip. Removing a chip brings the text box back, with the text it had. A value you set from code above `max` is shown
   * as it is.
   * Removing a chip makes room again.
   *
   * @example
   * <ChipList v-model="tags" :max="3" aria-label="Tags" />
   *
   * @cckSemantic chip-list.max
   * @defaultValue not set
   */
  readonly max?: number | undefined;
  /**
   * Whether the list is disabled. The text box is natively disabled and the chips show no remove button. A disabled
   * `fieldset` around it and the `disabled` of the field disable it too.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the list is read-only. The text box is focusable and read-only, and the chips show no remove button.
   *
   * @cckSemantic chip-list.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the list is required. A submit is blocked while the list is empty, and the text box carries
   * `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the list is invalid. `aria-invalid` appears only after `touched` or `submitted`.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an asynchronous validator is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the list is hidden. It sets the native `hidden` attribute on the root.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /**
   * Whether the user left the list. When not set, the list sets it after focus first leaves it.
   *
   * @remarks
   * Set it back to `false` when you reset the form from code: a typed text that is no chip then goes.
   */
  readonly touched?: boolean | undefined;
  /** Whether the user added or removed a value. When not set, the list sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the list. Bind it to the submit state of your forms library. When
   * not set, a `submit` event of the form sets it, a canceled one too, and a reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The entries, bound with `v-model`, in the order they were added: strings and `ChipListItem` objects. When not set,
   * the list keeps its own entries, which start as `defaultValue`.
   *
   * If you listen for changes and do not accept one, the old values stay. A value you set that holds duplicates or
   * empty texts is shown as given; only what the user types is checked.
   *
   * @cckSemantic chip-list.value
   * @cckParity Bound with `v-model`.
   * @defaultValue []
   */
  readonly modelValue?: ChipListValue<T> | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * native element.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start values of a list whose `v-model` is not bound. It is read once, when the list is created, and a reset of
   * the form restores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue []
   */
  readonly defaultValue?: ChipListValue<T> | undefined;
  /**
   * The tag or component to render as the root. The text box is always a native `<input>`. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`. The text box is always a native `<input>`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the root merges onto the one child of the default slot. The list puts its chips and its text box inside
   * the child. The children of the child are the chips you write; when there are none, the list draws one per value.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The events of the ChipList.
 *
 * @typeParam T - The type of the entries. When not set, it is `string`.
 */
export interface ChipListEmits<T extends ChipListEntry = string> {
  /**
   * Emits the new entries for `v-model` when the user adds, removes or toggles a chip, and when a reset of the form
   * changes them. It is the only change event, and it carries the entries only. It never fires when your code sets the
   * values.
   *
   * @remarks
   * With `addOnBlur`, a list that you disable while the user types adds the text, and this fires right after the disable.
   *
   * @example
   * <ChipList aria-label="Toppings" :model-value="toppings" @update:model-value="(next) => (toppings = next)" />
   *
   * @cckSemantic chip-list.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: (T | string)[]];
  /**
   * Emits when the focus leaves the list, not while it moves between its parts. Vue's own `blur` does not bubble,
   * so `@blur` on this component would otherwise never fire for an inner control. It carries the `focusout` event.
   *
   * @example
   * <ChipList v-model="value" aria-label="Toppings" @blur="touched = true" />
   *
   * @cckSemantic none
   * @cckParity The native `focusout` bubbles; this event reports it once, when the focus leaves.
   */
  blur: [event: FocusEvent];
}
