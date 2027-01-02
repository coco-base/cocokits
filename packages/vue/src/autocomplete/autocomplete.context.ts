import {
  inject,
  provide,
  type ComponentPublicInstance,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';
import type { AutocompleteEvent, AutocompleteParts, AutocompleteState } from '@cocokits/machines/autocomplete';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import type { AutocompleteHostInput } from '../internal/autocomplete-host';
import type { FormFieldContextValue } from '../internal/form-field-context';

/** What an option tells the Root about itself. */
export interface AutocompleteItemRegistration<T> {
  /** The registration key, never derived from the value. */
  readonly key: string;
  /** The option element. */
  readonly element: HTMLElement;
  /** The option's value, read live. */
  readonly value: T;
  /** Whether the option, or its group, is disabled. */
  readonly disabled: boolean;
  /** The option's own `id`, read when used. */
  readonly id: string | undefined;
  /** Whether a description part is mounted in the option. */
  readonly hasDescription: boolean;
  /** The registration key of the group around the option. */
  readonly groupKey: string | undefined;
  /** The text the filter matches: the `textValue`, else the text of the `AutocompleteItemText`; read when used. */
  readonly text: string | undefined;
  /** Tells the option it was chosen by the user: it emits `select`. */
  readonly chosen: (event: Event) => void;
}

/** What the input hands the Root: the text it binds and the label function it was given. */
export interface AutocompleteInputBinding {
  /** The label function of the input, read live. */
  readonly displayValue: () => ((value: never) => string) | undefined;
  /** The text bound by `v-model`; `undefined` while the input is not bound. */
  readonly boundText: () => string | undefined;
  /** Tells the input the user changed the text: it emits `update:modelValue`. */
  readonly emitText: (text: string) => void;
}

/** The `aria-*` attributes the input was given; the list takes its name from them. */
export interface AutocompleteInputAria {
  readonly label: string | undefined;
  readonly labelledby: string | undefined;
  readonly describedby: string | undefined;
}

/** What an AutocompleteRoot gives its parts. */
export interface AutocompleteContextValue<T = unknown> {
  /** The props of every part, from the machine (the input and the list compute theirs again with their own `aria-*`). */
  readonly parts: ComputedRef<AutocompleteParts<T>>;
  /** The machine state as the Root computed it, without the input's own `aria-*`. */
  readonly state: ComputedRef<AutocompleteState<T>>;
  /** What the enclosing FormField gives the Autocomplete: the ids only while it is the field's control. */
  readonly field: ComputedRef<FormFieldControlContext | undefined>;
  /** Whether the list is open. */
  readonly open: ComputedRef<boolean>;
  /** Whether the list is in the document: open, or closed with its exit animation still running. */
  readonly mounted: ShallowRef<boolean>;
  /** The input element; `null` until it mounted. */
  readonly inputElement: ShallowRef<HTMLElement | null>;
  /** Makes the element of this input instance the live `inputElement`; `null` on unmount. */
  readonly followInput: (instance: ComponentPublicInstance | null) => void;
  /** The element the list lines up with: the FormField's input wrapper, else the input. */
  readonly anchorElement: ComputedRef<HTMLElement | null>;
  /** The facts of the text box that a Chip list hosts as the input; `null` for a standalone input. */
  readonly hostedInput: ComputedRef<AutocompleteHostInput | null>;
  /** The clear part element: a press on it does not close the list. */
  readonly clearElement: ShallowRef<HTMLElement | null>;
  /** The list element; `null` while it is not rendered. */
  readonly contentElement: ShallowRef<HTMLElement | null>;
  /** Whether a dismiss layer of the list is active, so Escape reaches the list's layer. */
  readonly layerActive: ShallowRef<boolean>;
  /** Goes up for each request to scroll the highlighted option into view; the list answers once it is placed. */
  readonly reveal: Readonly<Ref<number>>;
  /** Hands an event of a part to the machine and applies the changes it accepts. */
  readonly send: (event: AutocompleteEvent) => void;
  /** Tells the Root which `aria-*` the input was given. */
  readonly setInputAria: (aria: AutocompleteInputAria) => void;
  /**
   * Gives the Root the FormField the input stands in, which then is the Autocomplete's field; `undefined` for an
   * input outside a field, in a zone of one, hosted by a Chip list, or gone.
   */
  readonly reportInputField: (field: FormFieldContextValue | undefined) => void;
  /** Gives the Root the text binding of the input. */
  readonly bindInput: (binding: AutocompleteInputBinding) => void;
  /** Records whether the input has focus. */
  readonly setFocused: (focused: boolean) => void;
  /** Closes the list without a report, as a lock does. */
  readonly closeQuietly: () => void;
  /** Records that the user has left the input. */
  readonly setTouched: () => void;
  /** Whether an outside press is being decided. */
  readonly isFocusOutHeld: () => boolean;
  /** Holds back the close a focus move would cause while an outside press is decided. */
  readonly holdFocusOut: (hold: boolean) => void;
  /** Tells the Root an empty part is mounted; returns the function that tells it the part is gone. */
  readonly registerEmpty: () => () => void;
  /** Whether the config or the root disables an option, from its value. */
  readonly optionDisabled: (value: T) => boolean | undefined;
  /** Registers (or updates) an option; returns the function that removes it. */
  readonly registerItem: (item: AutocompleteItemRegistration<T>) => () => void;
  /** The keys of the registered options of one group, so the group hides while the text matches none of them. */
  readonly groupItemKeys: (groupKey: string) => readonly string[];
}

/** Injection key of the autocomplete context. Not exported from any entry point. */
export const AUTOCOMPLETE_KEY: InjectionKey<AutocompleteContextValue> = Symbol('cck-autocomplete');

/** The group around an option. Not exported from any entry point. */
export interface AutocompleteGroupContext {
  /** The registration key of the group (for the label id). */
  readonly key: string;
  /** Whether the group is disabled. */
  readonly disabled: ComputedRef<boolean>;
}

/** Injection key of the group context. Not exported from any entry point. */
export const AUTOCOMPLETE_GROUP_KEY: InjectionKey<AutocompleteGroupContext> = Symbol('cck-autocomplete-group');

/** What an option gives its parts. Not exported from any entry point. */
export interface AutocompleteItemContext {
  /** The registration key of the option. */
  readonly key: string;
  /** The option's own `id`, read when used. */
  readonly itemId: () => string | undefined;
  /** A description part mounted; returns the function that tells the option it is gone. */
  readonly describe: () => () => void;
  /** Tells the option which element holds its text; `null` on unmount. */
  readonly setTextElement: (element: HTMLElement | null) => void;
  /** Tells the option that its text part rendered again, so the filter reads the new text. */
  readonly textChanged: () => void;
  /** Whether the option is selected: its indicator then holds its icon. */
  readonly selected: ComputedRef<boolean>;
}

/** Injection key of the option context. Not exported from any entry point. */
export const AUTOCOMPLETE_ITEM_KEY: InjectionKey<AutocompleteItemContext> = Symbol('cck-autocomplete-item');

/**
 * The context of the nearest AutocompleteRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside an AutocompleteRoot.
 */
export function useAutocompleteContext<T>(part: string): AutocompleteContextValue<T> {
  const context = inject(AUTOCOMPLETE_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <AutocompleteRoot>.`);
  return context as unknown as AutocompleteContextValue<T>;
}

/**
 * Provides the context of an AutocompleteRoot. The context of an Autocomplete of `T` is read by the parts as one of
 * `unknown`, so it is passed as `unknown` here and the one cast sits in this file.
 *
 * @param context - The context, built by the AutocompleteRoot.
 */
export function provideAutocomplete(context: unknown): void {
  provide(AUTOCOMPLETE_KEY, context as AutocompleteContextValue);
}
