import type { AutocompleteLabels, AutocompleteOptionConfig } from '@cocokits/machines/autocomplete';

export type { AutocompleteLabels, AutocompleteOptionConfig };

/**
 * The value of an Autocomplete. A single one holds a `T`, or `null` for nothing. One with `multiple` holds a list of `T`.
 *
 * @remarks
 * A text the user typed is a value too, so a `string` joins the type unless `requireSelection` is `true`.
 *
 * @typeParam T - The type of the value of an option. The default is `string`.
 * @typeParam M - Whether the Autocomplete is `multiple`: the type of the `multiple` prop. `true` makes the value a list.
 * @typeParam R - Whether the value must be an option: the type of the `requireSelection` prop. Without `true` the value can be a typed text.
 */
export type AutocompleteValueOf<T = string, M extends boolean = false, R extends boolean = false> = M extends true
  ? readonly (T | (R extends true ? never : string))[]
  : (R extends true ? T : T | string) | null;

/**
 * Props of the {@link AutocompleteRoot}. The root renders no element: it holds the state and gives it to its parts.
 *
 * Put the `FormField` around the `AutocompleteInput` or around the root: its Label names the input either way.
 *
 * @example
 * <AutocompleteRoot v-model="fruit">
 *   <AutocompleteInput aria-label="Fruit" />
 *   <AutocompleteCancel />
 *   <AutocompleteContent>
 *     <AutocompleteGroup>
 *       <AutocompleteLabel>Fruit</AutocompleteLabel>
 *       <AutocompleteItem value="Apple">
 *         <AutocompleteOptionLeading><SvgIcon icon-name="heart" /></AutocompleteOptionLeading>
 *         <AutocompleteItemIndicator />
 *         <AutocompleteItemText>Apple</AutocompleteItemText>
 *         <AutocompleteOptionDescription>Sweet and crisp</AutocompleteOptionDescription>
 *       </AutocompleteItem>
 *     </AutocompleteGroup>
 *     <AutocompleteSeparator />
 *     <AutocompleteEmpty>No fruit found</AutocompleteEmpty>
 *   </AutocompleteContent>
 * </AutocompleteRoot>
 * @typeParam T - The type of an option's value. Defaults to `string`.
 * @typeParam M - The type of `multiple`: `true` makes the value a list. Defaults to `false`.
 * @typeParam R - The type of `requireSelection`: `true` takes the typed text out of the value type. Defaults to `false`.
 * @cckPart root
 */
export interface AutocompleteRootProps<T = string, M extends boolean = false, R extends boolean = false> {
  /**
   * The chosen value, bound with `v-model`. A single Autocomplete holds one value, or `null` for nothing. One with `multiple` holds a list.
   *
   * When not set, the Autocomplete keeps its own value, which starts as `defaultValue`. When the value changes from outside, the text of the input follows its label.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @example
   * <AutocompleteRoot v-model="fruit">
   *   ...
   * </AutocompleteRoot>
   * <!-- In the script: const fruit = ref<string | null>('Apple'); -->
   * @cckSemantic autocomplete.value
   * @cckParity Bound with `v-model`.
   */
  readonly modelValue?: AutocompleteValueOf<T, M, R> | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. Vue fills it. The component declares it so the modifiers do not reach the DOM.
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of an Autocomplete whose `v-model` is not bound. It is read once, when the Autocomplete is created. A form reset restores it.
   *
   * `null` starts with nothing chosen.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue null (an empty list with `multiple`)
   */
  readonly defaultValue?: AutocompleteValueOf<T, M, R> | undefined;
  /**
   * Whether the list is open, bound with `v-model:open`. When not set, the Autocomplete keeps its own open state, which starts as `defaultOpen`.
   *
   * @remarks
   * A disabled or read-only Autocomplete never opens, and an open list closes and emits `false`. It stays closed after that, also when you still pass `true`. The user opens it again, or you pass `false` and then `true`.
   *
   * @cckSemantic autocomplete.open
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
   * The start open state of an Autocomplete whose `open` is not bound. The list mounts after hydration, so one that starts open is closed on the server.
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Whether the user can choose more than one option. The value is then a list. Choosing an option adds it or removes it.
   *
   * @remarks
   * After a choice the text of the input empties and the list stays open. The Autocomplete draws no chips: show the chosen values yourself.
   *
   * @example
   * <AutocompleteRoot multiple v-model="fruits">
   *   ...
   * </AutocompleteRoot>
   * <!-- In the script: const fruits = ref<string[]>([]); -->
   * @cckSemantic autocomplete.multiple
   * @defaultValue false
   */
  readonly multiple?: (M & boolean) | undefined;
  /**
   * Whether the value must be one of the options. By default a text that is no option is a value too. The value is then that text as a string, and it stays in the input.
   *
   * When not set, the value of the nearest `provideAutocompleteConfig`, then of the app-wide `autocomplete` config, then `false`.
   *
   * @remarks
   * When the user leaves the input or presses Enter with no option highlighted, the typed text becomes the option with that text. Upper and lower case do not matter. When no option has the text, it stays as typed. With `multiple` it is added to the list.
   *
   * With `requireSelection`, typing does not change the value. A list that closes with a typed text that names no option sets the value to `null`. The text stays, so you can show an error. With `multiple`, the chosen options stay.
   *
   * @example
   * <AutocompleteRoot v-model="country" require-selection>
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.requireSelection
   * @defaultValue false
   */
  readonly requireSelection?: (R & boolean) | undefined;
  /**
   * Whether the first enabled option that matches is highlighted when the list opens and after each change of the text. When not set, no option is highlighted until a key or the pointer moves to one.
   *
   * When not set, the value of the nearest `provideAutocompleteConfig`, then of the app-wide `autocomplete` config, then `false`.
   *
   * @cckSemantic autocomplete.autoHighlight
   * @cckParity Not spelled the same in every framework.
   * @defaultValue false
   */
  readonly autoHighlight?: boolean | undefined;
  /**
   * Whether the filter is off. By default typing narrows the options to those whose text contains the text of the input, without regard to case. Set it for a list that you narrow yourself, for example with a search on a server.
   *
   * @example
   * <AutocompleteRoot ignore-filter>
   *   <AutocompleteInput v-model="text" aria-label="City" />
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic none
   * @cckParity Only this framework has this member: the other frameworks have `filter`, which is on by default.
   * @defaultValue false
   */
  readonly ignoreFilter?: boolean | undefined;
  /**
   * How two values are compared: the name of a field of the values, or a function. Use it when the values are objects. When not set, the values are compared with `Object.is`.
   *
   * @example
   * <AutocompleteRoot by="id">
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.isItemEqual
   * @cckParity A field name or a function of the two values.
   * @defaultValue Object.is
   */
  readonly by?: string | ((a: NonNullable<T>, b: NonNullable<T>) => boolean) | undefined;
  /**
   * A function that turns a value into the text that the hidden form input sends. When not set, the value is turned into text with `String`. A typed text is sent as it is.
   *
   * @example
   * <AutocompleteRoot name="user" :item-to-string-value="(user) => String(user.id)">
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.itemToStringValue
   * @cckParity A function of the option value that returns a string.
   * @defaultValue String
   */
  readonly itemToStringValue?: ((value: NonNullable<T>) => string) | undefined;
  /**
   * A function that gives the state of an option from its value and label. It can disable an option. An option that sets its own `disabled` keeps it.
   *
   * When not set, the value of the nearest `provideAutocompleteConfig`, then of the app-wide `autocomplete` config.
   *
   * @example
   * <AutocompleteRoot :option-config="({ value }) => ({ disabled: value === 'Durian' })">
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.optionConfig
   */
  readonly optionConfig?: AutocompleteOptionConfig<NonNullable<T>> | undefined;
  /**
   * The built-in texts, one at a time. `clear` is the accessible name of the clear part. When not set, the value of the nearest `provideAutocompleteConfig`, then of the app-wide `autocomplete` config, then English.
   *
   * @example
   * <AutocompleteRoot :labels="{ clear: 'Leeren' }">
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.labels
   * @defaultValue { clear: 'Clear' }
   */
  readonly labels?: Partial<AutocompleteLabels> | undefined;
  /**
   * Whether the Autocomplete is disabled. A disabling `fieldset` or a disabled `FormField` also disables it.
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the Autocomplete is read-only. The user can focus the input but the list never opens.
   * @cckSemantic autocomplete.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the Autocomplete needs a value before the form can submit. It turns on the native `required` check on the hidden input, and `aria-required` on the input.
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The input gets `aria-invalid` only after the user has left it or has tried to submit the form.
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /** Whether the user has left the input. A value you pass wins. When not set, the Autocomplete sets it after the first blur. */
  readonly touched?: boolean | undefined;
  /** Whether the user has changed the value. A value you pass wins. When not set, the Autocomplete sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins. When not set, a `submit` event of the form sets it, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The `name` that `FormData` sends. The visible input never has a name: hidden inputs next to it carry the value, one, or one per value with `multiple`. Without a name and without `required`, no hidden input is made.
   *
   * @example
   * <form>
   *   <AutocompleteRoot name="fruit" required>
   *     ...
   *   </AutocompleteRoot>
   * </form>
   * @cckSemantic autocomplete.name
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the Autocomplete is outside its form. When not set, the form around it owns the inputs.
   */
  readonly form?: string | undefined;
}

/**
 * The events of the `AutocompleteRoot`.
 */
export interface AutocompleteRootEmits<T = string, M extends boolean = false, R extends boolean = false> {
  /**
   * Emits with the new value after the user changes it. `v-model` listens to it. It is never emitted when you change the value yourself.
   *
   * @remarks
   * The user changes the value by a choice, by typing, by emptying the text, or by the clear part. A form reset changes it too.
   *
   * @example
   * <AutocompleteRoot :model-value="fruit" @update:model-value="(value) => console.log(value)">
   *   ...
   * </AutocompleteRoot>
   * @cckSemantic autocomplete.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries no reason.
   */
  'update:modelValue': [value: AutocompleteValueOf<T, M, R>];
  /**
   * Emits with the new open state after the user opens or closes the list. It also emits `false` when the Autocomplete becomes disabled or read-only and closes the list. `v-model:open` listens to it.
   *
   * @remarks
   * It is not emitted when you change `open` yourself, with one exception. When you set `open` to `true` while the Autocomplete is disabled or read-only, it is answered with one `false`. The answer comes at the latest when that state ends. An `open` of `true` in the first render of such an Autocomplete is not reported.
   *
   * @cckSemantic autocomplete.openChange
   * @cckParity The `update:open` event is the only change event; it carries no reason.
   */
  'update:open': [open: boolean];
}
