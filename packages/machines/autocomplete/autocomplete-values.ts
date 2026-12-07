import { isSameValue, isSelectItemVisible, visibleSelectItems } from '../select';
import type { AutocompleteLabels, AutocompleteState } from './autocomplete.types';

/** The built-in texts of the Autocomplete. */
export const DEFAULT_AUTOCOMPLETE_LABELS: AutocompleteLabels = { clear: 'Clear' };

const isNullish = (value: unknown): boolean => value === undefined || value === null;

/**
 * The text of a value: `itemToStringLabel(value)`, else `String(value)`; `''` for `null` and `undefined`. Never the
 * content of an option (D5), so it reads the same while the list is closed and its options are not mounted.
 *
 * @param state - The state, for `itemToStringLabel`.
 * @param value - A single value.
 * @returns The text.
 */
export function autocompleteValueText<T>(
  state: Pick<AutocompleteState<T>, 'itemToStringLabel'>,
  value: T | null | undefined,
): string {
  if (isNullish(value)) return '';
  return state.itemToStringLabel ? state.itemToStringLabel(value as T) : String(value);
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
 * `query` is empty and `inputValue` is the text of the value (with `multiple`, empty).
 *
 * @param init - The state without the defaults. `inputValue` stays as given when it is.
 * @returns The state.
 */
export function createAutocompleteState<T = string>(
  init: Omit<AutocompleteState<T>, 'inputValue'> & { readonly inputValue?: string | undefined },
): AutocompleteState<T> {
  const state = { ...init, filter: init.filter !== false, query: init.query ?? '' };
  return { ...state, inputValue: init.inputValue ?? autocompleteStateText({ ...state, inputValue: '' }) };
}
