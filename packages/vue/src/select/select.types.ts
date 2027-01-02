import type { Component } from 'vue';
import type { AsTag, Direction } from '@cocokits/vue-core';
import type { SelectOpenReason, SelectValueReason } from '@cocokits/machines/select';

export type { SelectOpenReason, SelectValueReason };

/**
 * The value of a Select. A single Select holds a `T`, or `null` for nothing. A Select with `multiple` holds a list of `T`.
 *
 * @typeParam T - The type of the value of one item. When not set, it is `string`.
 * @typeParam M - Whether the Select is `multiple`: `true` makes the value a list. When not set, it is `false`.
 */
export type SelectValueOf<T = string, M extends boolean = false> = M extends true ? readonly T[] : T | null;

/**
 * One entry of the `items` prop: a value, the label that the trigger shows for it, and whether it is disabled.
 *
 * @typeParam T - The type of the value. When not set, it is `string`.
 */
export interface SelectItemData<T = string> {
  /** The value of the item. */
  readonly value: T;
  /**
   * The text that the trigger shows while the value is selected.
   */
  readonly label: string;
  /**
   * Whether a closed Select refuses a browser autofill to this item. When not set, the item takes part in autofill.
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
}

/**
 * The `items` of a Select: a list of entries, or, for text values, an object from value to label.
 *
 * @typeParam T - The type of the value of one item. When not set, it is `string`.
 */
export type SelectItems<T = string> = readonly SelectItemData<T>[] | Readonly<Record<string, string>>;

/**
 * Holds the value and the open state of a custom listbox. It renders a `<div>` that contains the parts, the hidden form inputs and the message of a blocked submit. It is not a native `<select>`.
 *
 * The Label of its FormField names the Select. Without one, add `aria-label` or `aria-labelledby` to the trigger.
 *
 * Write the parts inside it: a `SelectTrigger` with a `SelectValue` and a `SelectIcon`, and a `SelectContent` with `SelectItem` elements. The items mount with the list, so the list renders nothing while closed, on the server and in the first client render.
 *
 * Bind the value with `v-model`. It is a `T` or `null`, or a list of `T` with `multiple`. `T` is `string` unless the items carry something else. Then `itemToStringLabel`, `itemToStringValue` and `by` tell the Select how to show, send and compare the values.
 *
 * With `name` or `required`, the Select renders hidden native inputs. Then `FormData`, constraint validation, `form` and a form reset work.
 *
 * Inside a `FormField`, the trigger is the control of the field, and the list lines up with the input of the field.
 *
 * @example
 * <SelectRoot v-model="dish">
 *   <SelectTrigger aria-label="Dish">
 *     <SelectValue placeholder="Choose a dish" />
 *     <SelectIcon />
 *   </SelectTrigger>
 *   <SelectContent>
 *     <SelectGroup>
 *       <SelectLabel>Desserts</SelectLabel>
 *       <SelectItem value="Cake">
 *         <SelectItemIndicator />
 *         <SelectItemText>Cake</SelectItemText>
 *       </SelectItem>
 *     </SelectGroup>
 *     <SelectSeparator />
 *     <SelectItem value="Pizza">
 *       <SelectItemIndicator />
 *       <SelectItemText>Pizza</SelectItemText>
 *     </SelectItem>
 *   </SelectContent>
 * </SelectRoot>
 * @typeParam T - The type of the value of an item. The default is `string`.
 * @typeParam M - The type of `multiple`. `true` makes the value a list. The default is `false`.
 * @example
 * <SelectRoot v-model="dishes" multiple filter>
 *   <SelectTrigger aria-label="Dishes">
 *     <SelectValue placeholder="Choose dishes" />
 *     <SelectIcon />
 *   </SelectTrigger>
 *   <SelectContent>
 *     <SelectHeader><SelectSearch aria-label="Search dishes" /></SelectHeader>
 *     <SelectItem value="Cake">
 *       <SelectOptionLeading><SvgIcon icon-name="heart" /></SelectOptionLeading>
 *       <SelectItemText>Cake</SelectItemText>
 *       <SelectOptionDescription>Baked daily</SelectOptionDescription>
 *     </SelectItem>
 *     <SelectEmpty>No dish matches.</SelectEmpty>
 *     <SelectFooter><button type="button">Add a dish</button></SelectFooter>
 *   </SelectContent>
 * </SelectRoot>
 * @cckPart root
 */
export interface SelectRootProps<T = string, M extends boolean = false> {
  /**
   * The selected value, bound with `v-model`. A single Select holds one value, or `null` for nothing. A Select with `multiple` holds a list of values.
   *
   * When not set, the Select keeps its own value, which starts as `defaultValue`.
   *
   * `''` and an empty list also mean nothing is selected. If you listen for changes and do not accept one, the change still shows.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @example
   * <SelectRoot v-model="dish">
   *   ...
   * </SelectRoot>
   * <!-- In the script: const dish = ref<string | null>('Pizza'); -->
   * @cckSemantic select.value
   * @cckParity Bound with `v-model`.
   */
  readonly modelValue?: SelectValueOf<T, M> | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. Vue fills it. The component declares it so the modifiers do not reach the DOM.
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a Select whose `v-model` is not bound. It is read once, when the Select is created. A form reset restores it.
   *
   * `null` starts with nothing chosen. When not set, a form reset clears the Select.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   */
  readonly defaultValue?: SelectValueOf<T, M> | undefined;
  /**
   * Whether the list is open, bound with `v-model:open`. When not set, the Select keeps its own open state, which starts as `defaultOpen`.
   *
   * @remarks
   * A disabled or read-only Select never opens, and an open list closes and emits `false`. It stays closed after that, also when you still pass `true`. The user opens it again, or you pass `false` and then `true`.
   *
   * @cckSemantic select.open
   * @cckParity Bound with `v-model:open`.
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * The modifiers of `v-model:open`. Vue fills it. The component declares it so the modifiers do not reach the DOM.
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly openModifiers?: Record<string, true> | undefined;
  /**
   * The start open state of a Select whose `open` is not bound. It is read once, when the Select is created. A disabled or read-only Select never opens.
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Whether the user can choose more than one item. The value is then a list, in the order of the choices. Choosing an item adds it or removes it, and the list stays open.
   *
   * @example
   * <SelectRoot multiple v-model="dishes">
   *   ...
   * </SelectRoot>
   * <!-- In the script: const dishes = ref<string[]>(['Cake']); -->
   * @defaultValue false
   */
  readonly multiple?: (M & boolean) | undefined;
  /**
   * Whether the list has a search. The `SelectSearch` in the `SelectHeader` then shows, and the focus moves into it
   * when the list opens.
   *
   * @remarks Typing keeps the items whose text contains the query, ignoring case. The `SelectEmpty` shows when no
   * item matches. The query clears when the list closes.
   *
   * @example
   * <SelectRoot filter v-model="dish">
   *   ...
   * </SelectRoot>
   * @cckSemantic select.filter
   * @defaultValue false
   */
  readonly filter?: boolean | undefined;
  /**
   * The labels that the trigger shows, as data. Pass a list of `{ value, label }` entries, or, for text values, an object from value to label. When not set, the trigger shows the text from `itemToStringLabel`, then the text of the selected option, then the value as text.
   *
   * The trigger shows the label of the selected value; a Select with `multiple` shows the first label and `+N` for the others. The text of an option is known only after the page has loaded. Use `items` or `itemToStringLabel` to have the text in the server render. The text of an item should be equal to its label. A closed Select also uses these entries to match a browser autofill.
   *
   * @cckSemantic select.items
   * @cckParity Not available in every framework.
   */
  readonly items?: SelectItems<T> | undefined;
  /**
   * A function that turns a value into the text that the trigger shows when `items` has no label for it. It also gives the type-to-search text of an item that has no text. When not set, the trigger shows the text of the selected option, known after the page has loaded, then the value as text with `String`.
   * @cckSemantic select.itemToStringLabel
   * @cckParity Not available in every framework.
   * @defaultValue String
   */
  readonly itemToStringLabel?: ((value: T) => string) | undefined;
  /**
   * A function that turns a value into the text that the hidden form input sends. The browser autofill uses it to find the item. When not set, the value is turned into text with `String`.
   * @cckSemantic select.itemToStringValue
   * @cckParity A function of the item value that returns a string.
   * @defaultValue String
   */
  readonly itemToStringValue?: ((value: T) => string) | undefined;
  /**
   * How the value of an item is compared with the selected value. Pass the name of a field to compare, or a function. Use it when the values are objects.
   *
   * When not set, the values are compared with `Object.is`.
   *
   * @example
   * <SelectRoot v-model="dish" by="id">
   *   ...
   * </SelectRoot>
   * @cckSemantic select.isItemEqual
   * @cckParity A key name or a compare function.
   * @defaultValue Object.is
   */
  readonly by?: string | ((a: T, b: T) => boolean) | undefined;
  /**
   * How long a pause, in milliseconds, empties the type-to-find text. A letter is matched at once. When not set, the `typeaheadDebounceInterval` of the Select config applies, else 500.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @defaultValue 500
   */
  readonly typeaheadDebounceInterval?: number | undefined;
  /**
   * Whether an option with the value `null` or `undefined` is chosen like any other option. When not set, the `canSelectNullableOptions` of the Select config applies, else such an option clears a single Select.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @defaultValue false
   */
  readonly canSelectNullableOptions?: boolean | undefined;
  /**
   * The native `autocomplete` value of the hidden form inputs. A browser autofill that writes to them chooses the matching item of a single Select. When not set, the value is `'off'`.
   * @cckSemantic select.autocomplete
   * @cckParity Spelled as the native `autocomplete` attribute.
   * @defaultValue 'off'
   */
  readonly autocomplete?: string | undefined;
  /**
   * The text that the hidden input of a single Select carries while nothing is selected. When not set, the input carries an empty text.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @defaultValue ''
   */
  readonly nullableValue?: string | undefined;
  /**
   * Whether the Select is disabled. A disabling `fieldset` or a disabled `FormField` also disables it.
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the Select is read-only. The user can focus it but it never opens.
   * @cckSemantic select.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the Select needs a value before the form can submit. It turns on the native `required` check on the hidden input, and `aria-required` on the trigger.
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The trigger gets `aria-invalid` only after the user has left it or has tried to submit the form.
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running. The FormField around the Select shows it.
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /** Whether the user left the Select. A value you pass wins. When not set, the Select sets it after the first blur. */
  readonly touched?: boolean | undefined;
  /** Whether the user chose a value. A value you pass wins. When not set, the Select sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the Select. Bind it to the submit state of your forms library.
   * When not set, a `submit` event of the form sets it, a canceled one too, and a reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The `name` that `FormData` sends. Without a name and without `required`, no hidden input is made. When not set, the Select has no name.
   *
   * @example
   * <form>
   *   <SelectRoot name="dish" required>
   *     ...
   *   </SelectRoot>
   *   <button type="submit">Send</button>
   * </form>
   * @cckSemantic select.name
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the Select is outside its form. When not set, the form around the Select owns the inputs.
   */
  readonly form?: string | undefined;
  /**
   * The text direction of the Select and its list. The keys and the nested parts follow it. When not set, the nearest direction provider applies, and then `'ltr'`.
   *
   * Only a `dir` you pass is written on the root element.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly dir?: Direction | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The events of the `SelectRoot`.
 */
export interface SelectRootEmits<T = string, M extends boolean = false> {
  /**
   * Emits with the new value after the Select accepts a change. `v-model` listens to it. The value is one value or `null`, or a list with `multiple`.
   *
   * It carries the new value only, and no reason.
   *
   * @example
   * <SelectRoot :model-value="dish" @update:model-value="(value) => console.log(value)">
   *   ...
   * </SelectRoot>
   * @cckSemantic select.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries no reason.
   */
  'update:modelValue': [value: SelectValueOf<T, M>];
  /**
   * Emits with the new open state after the Select accepts a change of it. `v-model:open` listens to it.
   *
   * It carries the new state only, and no reason. It also emits `false` when the Select becomes disabled or read-only and closes the list. It is not emitted when you change `open` yourself, with one exception. When you set `open` to `true` while the Select is disabled or read-only, it is answered with one `false`. The answer comes at the latest when that state ends. An `open` of `true` in the first render of such a Select is not reported.
   *
   * @cckSemantic select.openChange
   * @cckParity The `update:open` event is the only change event; it carries no reason.
   */
  'update:open': [open: boolean];
  /**
   * Emits once when the focus leaves the Select. The trigger and the open list, with its search, count as one place,
   * so a move between them emits nothing. It carries the `blur` or `focusout` event of the part the focus left.
   *
   * @remarks Vue's own `blur` does not bubble, so `@blur` on this component would otherwise never fire.
   *
   * @example
   * <SelectRoot v-model="dish" @blur="touched = true">...</SelectRoot>
   *
   * @cckSemantic none
   * @cckParity The native `blur` does not bubble; this event reports it once, when the focus leaves.
   */
  blur: [event: FocusEvent];
}

/**
 * The button that shows the choice and opens the list. It renders a `<button>` with the role `combobox`. It sets `aria-expanded`, `aria-haspopup="listbox"` and, while the list is mounted, `aria-controls`.
 *
 * Name it with the label of a `FormField`, or with `aria-label` or `aria-labelledby`. The list gets the same name. `aria-describedby` joins the ids of the field. Native button attributes and listeners fall through to it.
 *
 * @example
 * <SelectTrigger aria-label="Dish">
 *   <SelectValue placeholder="Choose a dish" />
 *   <SelectIcon />
 * </SelectTrigger>
 * @cckPart trigger
 */
export interface SelectTriggerProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The text that the trigger shows. It renders a `<span>` with the placeholder while nothing is selected, and with the selected labels otherwise. Give it the default slot to show something else.
 *
 * @example
 * <SelectValue placeholder="Choose a dish" />
 * @cckPart value
 * @cckPart placeholder
 */
export interface SelectValueProps {
  /**
   * The text that shows while nothing is selected. When not set, the trigger shows no text then.
   * @cckSemantic select.value.placeholder
   * @defaultValue ''
   */
  readonly placeholder?: string | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The icon that shows the trigger opens a list. It renders a `<span aria-hidden="true">`. Content you give it replaces the icon: your content, else the icon the theme names in `components.select.icons`, else the default `chevron-down`.
 *
 * @example
 * <SelectIcon />
 * @cckPart dropdownIcon
 */
export interface SelectIconProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}
