import type { HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type {
  AutocompleteLabels,
  AutocompleteOptionConfig,
  AutocompleteValueReason,
} from '@cocokits/machines/autocomplete';
import type { ReasonChangeEvent } from '@cocokits/shared';

export type { AutocompleteLabels, AutocompleteOptionConfig };

/**
 * Why the value changed.
 *
 * @cckValue option - The user chose or toggled an option.
 * @cckValue input - The user typed: the text is the value, or names an option, or was emptied.
 * @cckValue clear - The user pressed the clear part.
 * @cckValue form-reset - The owner form was reset.
 */
export type AutocompleteChangeReason = AutocompleteValueReason | 'form-reset';

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type AutocompleteChangeDetails = ReasonChangeEvent<AutocompleteChangeReason>;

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
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass all of them, `ref` included, to one element.
 */
export interface AutocompleteRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-state` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /**
   * The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself.
   */
  readonly ref: RefCallback<HTMLElement>;
}

/**
 * The `render` prop of an Autocomplete part: an element, or a function of the merged props. The function form does not
 * work from a Server Component.
 */
export type AutocompleteRender = ReactElement | ((props: AutocompleteRenderProps) => ReactElement);

/** A part: a function component with its `displayName`. */
export interface AutocompletePart<P> {
  (props: P): ReactElement;
  displayName: string;
}

/**
 * Props of the {@link AutocompleteRoot}. The root renders no element: it holds the state and gives it to its parts.
 *
 * @typeParam T - The type of an option's value. Defaults to `string`.
 * @typeParam M - The type of `multiple`: `true` makes the value a list. Defaults to `false`.
 * @typeParam R - The type of `requireSelection`: `true` takes the typed text out of the value type. Defaults to `false`.
 */
export interface AutocompleteRootProps<T = string, M extends boolean = false, R extends boolean = false> {
  /**
   * The input and the list: an `Autocomplete.Input`, an optional `Autocomplete.Clear` and an `Autocomplete.Content`. When not set, nothing shows.
   *
   * @example
   * <Autocomplete.Root>
   *   <Autocomplete.Input aria-label="Fruit" />
   *   <Autocomplete.Content>...</Autocomplete.Content>
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The chosen value. A single Autocomplete holds one value, or `null` for nothing. One with `multiple` holds a list.
   *
   * Setting it makes the Autocomplete controlled: if you do not update it after `onValueChange`, the change still shows. When not set, it keeps its own value, which starts as `defaultValue`. When the value changes from outside, the text of the input follows its label.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @example
   * const [fruit, setFruit] = useState<string | null>('Apple');
   * <Autocomplete.Root value={fruit} onValueChange={setFruit}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.value
   */
  readonly value?: AutocompleteValueOf<T, M, R> | undefined;
  /**
   * The start value of an Autocomplete that you do not control with `value`. `null` starts with nothing chosen.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue null (an empty list with `multiple`)
   */
  readonly defaultValue?: AutocompleteValueOf<T, M, R> | undefined;
  /**
   * Called after the user changes the value, and after a form reset that changes the value. It receives the new value and the details: the `reason` and the `event` behind the change. It is never called when you change `value` yourself.
   *
   * The `reason` tells a choice (`'option'`), typing (`'input'`, also when the text names an option), the clear part (`'clear'`) and a form reset (`'form-reset'`) apart. With `multiple`, the new value is a list.
   *
   * @example
   * <Autocomplete.Root onValueChange={(value, details) => console.log(value, details.reason)}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?:
    ((value: AutocompleteValueOf<T, M, R>, details: AutocompleteChangeDetails) => void) | undefined;
  /**
   * The text of the input. Setting it makes the text controlled, which is what a search against a server needs. When not set, the text starts as `defaultInputValue`, else as the label of the value, and the Autocomplete keeps it.
   *
   * @example
   * const [text, setText] = useState('');
   * <Autocomplete.Root filter={null} inputValue={text} onInputValueChange={setText}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.inputValue
   * @cckParity On a different part in some frameworks.
   */
  readonly inputValue?: string | undefined;
  /**
   * The start text of an Autocomplete that you do not control with `inputValue`.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue the label of the value
   */
  readonly defaultInputValue?: string | undefined;
  /**
   * Called after the user changes the text of the input. It is never called when you change `inputValue` yourself.
   *
   * @remarks
   * The text changes by typing, by a choice, by the clear part, or when the list closes.
   *
   * @example
   * <Autocomplete.Root onInputValueChange={(text) => search(text)}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.inputValueChange
   * @cckParity The change callback of this component.
   */
  readonly onInputValueChange?: ((text: string) => void) | undefined;
  /**
   * Whether the list is open. Setting it makes the open state controlled.
   *
   * When not set, it keeps its own open state, which starts as `defaultOpen`.
   *
   * @remarks
   * A disabled or read-only Autocomplete never opens, and an open list closes and calls `onOpenChange` with `false`. It stays closed after that, also when you still pass `true`. The user opens it again, or you pass `false` and then `true`.
   *
   * @cckSemantic autocomplete.open
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * The start open state of an Autocomplete that you do not control with `open`. The list mounts after hydration, so one that starts open is closed on the server.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Called after the user opens or closes the list, and once when the Autocomplete becomes disabled or read-only and closes it.
   *
   * @remarks
   * The user opens the list by a press, by typing or with the arrow keys. The user closes it with Escape, by a press outside, by choosing an option, or by moving the focus away. It is not called when you change `open` yourself, with one exception. When you set `open` to `true` while the Autocomplete is disabled or read-only, it is answered with one `false`. The answer comes at the latest when that state ends. An `open` of `true` in the first render of such an Autocomplete is not reported.
   *
   * @example
   * <Autocomplete.Root onOpenChange={(open) => console.log(open)}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.openChange
   * @cckParity The change callback of this component.
   */
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  /**
   * Whether the user can choose more than one option. The value is then a list. Choosing an option adds it or removes it.
   *
   * @remarks
   * After a choice the text of the input empties and the list stays open. The Autocomplete draws no chips: show the chosen values yourself.
   *
   * @example
   * const [fruits, setFruits] = useState<readonly string[]>([]);
   * <Autocomplete.Root multiple value={fruits} onValueChange={setFruits}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.multiple
   * @defaultValue false
   */
  readonly multiple?: M | undefined;
  /**
   * Whether the value must be one of the options. By default a text that is no option is a value too. The value is then that text as a string, and it stays in the input.
   *
   * When not set, the value of the nearest `AutocompleteConfigProvider`, then of the app-wide `autocomplete` config, then `false`.
   *
   * @remarks
   * When the user leaves the input or presses Enter with no option highlighted, the typed text becomes the option with that text. Upper and lower case do not matter. When no option has the text, it stays as typed. With `multiple` it is added to the list.
   *
   * With `requireSelection`, typing does not change the value. A list that closes with a typed text that names no option sets the value to `null`. The text stays, so you can show an error. With `multiple`, the chosen options stay.
   *
   * @example
   * <Autocomplete.Root requireSelection>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.requireSelection
   * @defaultValue false
   */
  readonly requireSelection?: R | undefined;
  /**
   * Whether the first enabled option that matches is highlighted when the list opens and after each change of the text. When not set, no option is highlighted until a key or the pointer moves to one.
   * When not set, the value of the nearest `AutocompleteConfigProvider`, then of the app-wide `autocomplete` config, then `false`.
   *
   * @cckSemantic autocomplete.autoHighlight
   * @cckParity Not spelled the same in every framework.
   * @defaultValue false
   */
  readonly autoHighlight?: boolean | undefined;
  /**
   * Whether typing narrows the options to those whose text contains the text of the input, without regard to case.
   * Pass `null` (or `false`) to switch it off, for a list that you narrow yourself, for example with a search on a server.
   *
   * @example
   * <Autocomplete.Root filter={null} inputValue={text} onInputValueChange={setText}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.filter
   * @cckParity Not spelled the same in every framework.
   * @defaultValue true
   */
  readonly filter?: boolean | null | undefined;
  /**
   * A function that tells whether the value of an option is the chosen value. Use it when the values are objects. When not set, the values are compared with `Object.is`.
   *
   * It must give the same answer when its two arguments swap places, because the order is not fixed.
   *
   * @example
   * <Autocomplete.Root isItemEqualToValue={(a, b) => a.id === b.id} itemToStringLabel={(user) => user.name}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.isItemEqual
   * @cckParity A function of the option value and the chosen value.
   * @defaultValue Object.is
   */
  readonly isItemEqualToValue?: ((itemValue: NonNullable<T>, value: NonNullable<T>) => boolean) | undefined;
  /**
   * A function that turns a value into the text of the input. The text of a value is never read from its option, because the options are not in the page while the list is closed. When not set, the text is `String(value)`.
   *
   * @remarks
   * A typed text is its own text. A value you set yourself can be a typed text, for example from a saved form. The function can get that string. When it gives no text for it, the string itself is shown.
   *
   * @example
   * <Autocomplete.Root itemToStringLabel={(user) => user.name}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.itemToStringLabel
   * @cckParity On a different part in some frameworks.
   * @defaultValue String
   */
  readonly itemToStringLabel?: ((value: NonNullable<T>) => string) | undefined;
  /**
   * A function that turns a value into the text that the hidden form input sends. When not set, the value is turned into text with `String`. A typed text is sent as it is.
   *
   * @example
   * <Autocomplete.Root name="user" itemToStringValue={(user) => String(user.id)}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.itemToStringValue
   * @cckParity A function of the option value that returns a string.
   * @defaultValue String
   */
  readonly itemToStringValue?: ((value: NonNullable<T>) => string) | undefined;
  /**
   * A function that gives the state of an option from its value and label. It can disable an option. An option that sets its own `disabled` keeps it.
   *
   * When not set, the value of the nearest `AutocompleteConfigProvider`, then of the app-wide `autocomplete` config.
   *
   * @example
   * <Autocomplete.Root optionConfig={({ value }) => ({ disabled: value === 'Durian' })}>
   *   ...
   * </Autocomplete.Root>
   * @cckSemantic autocomplete.optionConfig
   */
  readonly optionConfig?: AutocompleteOptionConfig<NonNullable<T>> | undefined;
  /**
   * The built-in texts, one at a time. `clear` is the accessible name of the clear part. When not set, the value of the nearest `AutocompleteConfigProvider`, then of the app-wide `autocomplete` config, then English.
   *
   * @example
   * <Autocomplete.Root labels={{ clear: 'Leeren' }}>
   *   ...
   * </Autocomplete.Root>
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
   * @defaultValue false
   */
  readonly readOnly?: boolean | undefined;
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
  /**
   * Whether the user has left the input. A value you pass wins. When not set, the Autocomplete sets it after the first blur.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has changed the value. A value you pass wins. When not set, the Autocomplete sets it after the first change.
   */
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
   *   <Autocomplete.Root name="fruit" required>
   *     ...
   *   </Autocomplete.Root>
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

/** The {@link AutocompleteRoot}: a generic function component, `Autocomplete.Root<T, M, R>`, with its `displayName`. */
export interface AutocompleteRootComponent {
  <T = string, M extends boolean = false, R extends boolean = boolean>(
    props: AutocompleteRootProps<T, M, R>,
  ): ReactElement;
  displayName: string;
}
