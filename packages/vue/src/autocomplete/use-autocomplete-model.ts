import { computed, toRaw, watch, type ComputedRef, type ModelRef, type Ref } from 'vue';
import { useDefaultModel } from '../internal/use-default-model';
import type { AutocompleteRootProps, AutocompleteValueOf } from './autocomplete.types';

/** What {@link useAutocompleteModel} returns. */
export interface AutocompleteModel<T, M extends boolean, R extends boolean> {
  /** The value: bound with `v-model`, or kept by the Autocomplete when it is not bound. */
  readonly model: ModelRef<AutocompleteValueOf<T, M, R> | undefined>;
  /** The value at mount, which a form reset restores: the bound or default value, else `null` or an empty list. */
  readonly mountValue: AutocompleteValueOf<T, M, R>;
  /** Writes the value at mount back for a form reset, when the value differs from it. */
  readonly restore: () => void;
  /** Whether several options can be chosen. */
  readonly multiple: ComputedRef<boolean>;
  /** The value as a part gets it: never `undefined`, an unbound Autocomplete is `null` or an empty list. */
  readonly current: ComputedRef<AutocompleteValueOf<T, M, R>>;
  /** The value of a single Autocomplete, `null` while it has none. */
  readonly single: () => T | null;
  /** The value as the machine reads it, which knows a typed text by itself. */
  readonly stateValue: () => T | readonly T[] | null | undefined;
  /** Writes a value the machine accepted; the model emits `update:modelValue`. */
  readonly write: (value: T | string | readonly (T | string)[] | null) => void;
  /** How two values are compared: `by` as a field name or a function, else `Object.is`. */
  readonly same: (a: T, b: T) => boolean;
}

/**
 * The value of an Autocomplete as a model, and what the root reads from its props about it. It lives in a `.ts` file
 * so that the generic `T` of the component keeps its type for the compiler and the linter alike.
 *
 * @param props - The props of the AutocompleteRoot.
 * @returns The model, the value at mount and the helpers around the value.
 */
export function useAutocompleteModel<T, M extends boolean, R extends boolean>(
  props: AutocompleteRootProps<T, M, R>,
): AutocompleteModel<T, M, R> {
  const model = useDefaultModel(props, 'modelValue', props.defaultValue);
  // The model reads `defaultValue` only while the prop is unbound, so a bound `null` stays `null`.
  const empty = computed(() => (props.multiple ? [] : null) as AutocompleteValueOf<T, M, R>);
  const current = computed(() => model.value ?? empty.value);
  const mountValue = current.value;
  const same = (a: T, b: T): boolean => {
    const { by } = props;
    if (by === undefined) return Object.is(a, b);
    // The `T` of a state that can hold `null` has the `null` in it; `by` compares the values of options.
    if (typeof by === 'function') return (by as (a: T, b: T) => boolean)(a, b);
    const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
    return isObject(a) && isObject(b) ? Object.is(Reflect.get(a, by), Reflect.get(b, by)) : Object.is(a, b);
  };
  return {
    model,
    mountValue,
    restore: () => {
      // A parent that keeps the value in a `ref` gives a list back as another, reactive object.
      if (toRaw(current.value) !== toRaw(mountValue)) model.value = mountValue;
    },
    multiple: computed(() => !!props.multiple),
    current,
    single: () => (model.value ?? null) as T | null,
    stateValue: () => model.value as T | readonly T[] | null | undefined,
    write: (value) => {
      model.value = value as AutocompleteValueOf<T, M, R>;
    },
    same,
  };
}

/**
 * Shows the text of the value again when the app resets its form from code: `touched` goes back to `false`. A typed
 * text that is no option is not in the value, so the value may not change then. Never while the user is in the field.
 *
 * @param props - The props of the AutocompleteRoot.
 * @param focused - Whether the focus is in the input.
 * @param localText - The text the user typed or chose, or `null` while the text is the one of the value.
 */
export function watchFormReset(
  props: { readonly touched?: boolean | undefined },
  focused: Readonly<Ref<boolean>>,
  localText: Ref<string | null>,
): void {
  watch(
    () => props.touched,
    (now, before) => {
      if (before === true && now === false && !focused.value) localText.value = null;
    },
  );
}

/**
 * Whether the value that came back is the one the user set. An app can hold `null` as an empty text, so the two empty
 * values count as the same.
 *
 * @param user - The value the user set, if the user set one.
 * @param value - The value the app gives now.
 * @returns Whether the text has moved with the user already.
 */
export function isUserValue(user: { readonly value: unknown } | null, value: unknown): boolean {
  if (user === null) return false;
  return Object.is(user.value, value) || ((user.value ?? '') === '' && (value ?? '') === '');
}
