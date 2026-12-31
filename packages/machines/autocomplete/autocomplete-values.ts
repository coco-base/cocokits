import { isSameValue, isSelectItemVisible, itemLabel, visibleSelectItems, type SelectItem } from '../select';
import type { AutocompleteLabels, AutocompleteState } from './autocomplete.types';

/** The built-in texts of the Autocomplete. */
export const DEFAULT_AUTOCOMPLETE_LABELS: AutocompleteLabels = { clear: 'Clear' };

const isNullish = (value: unknown): boolean => value === undefined || value === null;

/** The facts that tell a typed text from the value of an option. */
type TextFacts<T> = Pick<AutocompleteState<T>, 'requireSelection' | 'typed'>;

/**
 * Turns a value into a string with a function of the author. The function knows the values of the options. A text
 * the user typed is no such value, so it stands for itself. A string from elsewhere, such as a saved form, can be a
 * typed text too: when the function gives no string for it, it stands for itself.
 */
function stringOf<T>(state: TextFacts<T>, toString: ((value: T) => string) | undefined, value: T): string {
  if (!toString) return String(value);
  if (typeof value !== 'string' || state.requireSelection === true) return toString(value);
  if (state.typed?.includes(value)) return value;
  try {
    const text: unknown = toString(value);
    return typeof text === 'string' ? text : value;
  } catch {
    return value;
  }
}

/** The text of the value of an option, which is never a typed text. */
export function autocompleteOptionText<T>(state: Pick<AutocompleteState<T>, 'itemToStringLabel'>, value: T): string {
  return isNullish(value) ? '' : (state.itemToStringLabel ?? String)(value);
}

/**
 * The enabled option a typed text names: its label, or the text of its value, equals the text without regard to case.
 *
 * @param state - The state. Every option counts, also one the filter hides.
 * @param text - The trimmed text.
 * @returns The option, or `undefined`.
 */
export function typedOption<T>(state: AutocompleteState<T>, text: string): SelectItem<T> | undefined {
  const wanted = text.toLowerCase();
  const names = (candidate: string): boolean => candidate.trim().toLowerCase() === wanted;
  return state.items.find(
    (item) =>
      item.disabled !== true &&
      !isNullish(item.value) &&
      (names(autocompleteOptionText(state, item.value)) || names(itemLabel(state, item))),
  );
}

/**
 * The text of a value: `itemToStringLabel(value)`, else `String(value)`; `''` for `null` and `undefined`. A typed text
 * is its own text. Never the content of an option (D5), so it reads the same while the list is closed and its options
 * are not mounted.
 *
 * @param state - The state, for `itemToStringLabel`, `requireSelection` and `typed`.
 * @param value - A single value.
 * @returns The text.
 */
export function autocompleteValueText<T>(
  state: Pick<AutocompleteState<T>, 'itemToStringLabel'> & TextFacts<T>,
  value: T | null | undefined,
): string {
  if (isNullish(value)) return '';
  return stringOf(state, state.itemToStringLabel, value as T);
}

/** The text of the state's own value: `''` with `multiple`, where the text is only the search text. */
export function autocompleteStateText<T>(state: AutocompleteState<T>): string {
  return state.multiple === true ? '' : autocompleteValueText(state, state.value as T | null | undefined);
}

/** Whether there is a value: not `null`, `undefined` or `''` single; not empty with `multiple`. */
export function hasAutocompleteValue<T>(state: Pick<AutocompleteState<T>, 'value' | 'multiple'>): boolean {
  const { value } = state;
  if (state.multiple === true) return Array.isArray(value) && value.length > 0;
  return !isNullish(value) && (value as unknown) !== '';
}

/** The first enabled visible option with the query given, for auto highlight. */
export function firstEnabled<T>(state: AutocompleteState<T>, query: string): string | null {
  const probe = { ...state, query };
  return state.items.find((item) => item.disabled !== true && isSelectItemVisible(probe, item))?.key ?? null;
}

/** The selected enabled visible option, else the first (or last) enabled visible one. */
export function selectedOrEdge<T>(state: AutocompleteState<T>, edge: 'first' | 'last'): string | null {
  const enabled = visibleSelectItems(state).filter((item) => item.disabled !== true);
  const selected = enabled.find((item) =>
    state.multiple === true
      ? Array.isArray(state.value) && state.value.some((value) => isSameValue(state, value as T, item.value))
      : !isNullish(state.value) && isSameValue(state, state.value as T, item.value),
  );
  return (selected ?? (edge === 'first' ? enabled[0] : enabled.at(-1)))?.key ?? null;
}

/**
 * Builds the full state from the author's props and the tracked facts. The filter is on unless `filter` is `false`,
 * `query` is empty and `inputValue` is the text of the value (with `multiple`, empty). Without `requireSelection` the
 * value can be a typed text, so the functions of the author get only values of options.
 *
 * @param init - The state without the defaults. `inputValue` stays as given when it is.
 * @returns The state.
 */
export function createAutocompleteState<T = string>(
  init: Omit<AutocompleteState<T>, 'inputValue'> & { readonly inputValue?: string | undefined },
): AutocompleteState<T> {
  const { isItemEqual, itemToStringValue } = init;
  const free = init.requireSelection !== true;
  const state = {
    ...init,
    filter: init.filter !== false,
    query: init.query ?? '',
    isItemEqual:
      free && isItemEqual
        ? (a: T, b: T) => (typeof a === 'string') === (typeof b === 'string') && isItemEqual(a, b)
        : isItemEqual,
    itemToStringValue:
      free && itemToStringValue ? (value: T) => stringOf(init, itemToStringValue, value) : itemToStringValue,
  };
  return { ...state, inputValue: init.inputValue ?? autocompleteStateText({ ...state, inputValue: '' }) };
}
