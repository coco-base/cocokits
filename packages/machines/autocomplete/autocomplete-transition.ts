import { isSameValue, isSelectItemVisible, selectedValues, type SelectItem } from '../select';
import type {
  AutocompleteEvent,
  AutocompleteInitialHighlight,
  AutocompleteOpenReason,
  AutocompleteState,
  AutocompleteTransition,
} from './autocomplete.types';
import {
  autocompleteStateText,
  autocompleteValueText,
  firstEnabled,
  hasAutocompleteValue,
  selectedOrEdge,
} from './autocomplete-values';

type Dismiss = Extract<AutocompleteEvent, { type: 'LIST.DISMISS' }>;

const interactive = <T>(state: AutocompleteState<T>): boolean => state.disabled !== true && state.readOnly !== true;

const findItem = <T>(state: AutocompleteState<T>, key: string | undefined): SelectItem<T> | undefined =>
  state.items.find((candidate) => candidate.key === key);

/** The highlight after the text changed: the first enabled option with auto highlight, none when the old one is hidden. */
function highlightAfterTyping<T>(
  state: AutocompleteState<T>,
  text: string,
): Pick<AutocompleteTransition<T>, 'highlight'> {
  if (state.autoHighlight === true) return { highlight: firstEnabled(state, text) };
  const current = findItem(state, state.highlighted);
  const hidden = current !== undefined && !isSelectItemVisible({ ...state, query: text }, current);
  return hidden ? { highlight: null } : {};
}

function openedBy<T>(highlight: string | null): AutocompleteTransition<T> {
  return { open: { open: true, reason: 'input' }, query: '', highlight, reveal: highlight !== null };
}

function press<T>(state: AutocompleteState<T>): AutocompleteTransition<T> | null {
  if (!interactive(state) || state.open) return null;
  return openedBy(state.autoHighlight === true ? firstEnabled(state, '') : null);
}

function openByKey<T>(
  state: AutocompleteState<T>,
  initial: AutocompleteInitialHighlight,
): AutocompleteTransition<T> | null {
  if (!interactive(state) || state.open) return null;
  const query = { ...state, query: '' };
  if (initial === 'none') return openedBy(null);
  return openedBy(selectedOrEdge(query, initial === 'selected-or-first' ? 'first' : 'last'));
}

/** The value a typed text stands for, when it changes the value: `null` for an emptied text, the text with free text. */
function typedValue<T>(
  state: AutocompleteState<T>,
  text: string,
): Pick<AutocompleteTransition<T>, 'value' | 'valueReason'> {
  if (state.multiple === true) return {};
  const next = text === '' ? null : state.requireSelection === false ? (text as T) : undefined;
  if (next === undefined) return {};
  const same =
    next === null
      ? !hasAutocompleteValue(state)
      : state.value !== null && state.value !== undefined && isSameValue(state, state.value as T, next);
  return same ? {} : { value: next, valueReason: 'input' };
}

function type<T>(state: AutocompleteState<T>, text: string): AutocompleteTransition<T> | null {
  if (!interactive(state)) return null;
  const opens = state.open ? {} : { open: { open: true, reason: 'input' as const } };
  return {
    ...opens,
    inputValue: text,
    query: text,
    ...typedValue(state, text),
    ...highlightAfterTyping(state, text),
  };
}

/**
 * The text a close leaves in the input: as it is with `keepTextOnClose`, the text of the value (single,
 * `requireSelection`), `''` (multiple), else as it is.
 */
function closedText<T>(state: AutocompleteState<T>): Pick<AutocompleteTransition<T>, 'inputValue'> {
  if (state.keepTextOnClose === true) return {};
  if (state.multiple === true) return { inputValue: '' };
  return state.requireSelection === false ? {} : { inputValue: autocompleteStateText(state) };
}

function closedBy<T>(state: AutocompleteState<T>, reason: AutocompleteOpenReason): AutocompleteTransition<T> {
  return { open: { open: false, reason }, highlight: null, query: '', ...closedText(state) };
}

function dismiss<T>(state: AutocompleteState<T>, event: Dismiss): AutocompleteTransition<T> | null {
  return state.open ? closedBy(state, event.reason) : null;
}

/** Chooses one option: a single value closes the list and takes the label; `multiple` toggles and stays open. */
function choose<T>(state: AutocompleteState<T>, item: SelectItem<T> | undefined): AutocompleteTransition<T> | null {
  if (!item || item.disabled === true || !state.open || !isSelectItemVisible(state, item)) return null;
  if (state.multiple === true) {
    const current = selectedValues(state);
    const value = current.some((selected) => isSameValue(state, selected, item.value))
      ? current.filter((selected) => !isSameValue(state, selected, item.value))
      : [...current, item.value];
    return { value, valueReason: 'option', inputValue: '', query: '' };
  }
  const same = hasAutocompleteValue(state) && isSameValue(state, state.value as T, item.value);
  return {
    ...(same ? {} : { value: item.value, valueReason: 'option' as const }),
    open: { open: false, reason: 'select' },
    highlight: null,
    query: '',
    inputValue: autocompleteValueText(state, item.value),
  };
}

function pointerMove<T>(state: AutocompleteState<T>, key: string): AutocompleteTransition<T> | null {
  const item = findItem(state, key);
  const movable = state.open && item !== undefined && item.disabled !== true && isSelectItemVisible(state, item);
  return movable && key !== state.highlighted ? { highlight: key } : null;
}

function clear<T>(state: AutocompleteState<T>): AutocompleteTransition<T> | null {
  if (!interactive(state)) return null;
  const empty = state.multiple === true ? ([] as readonly T[]) : null;
  return {
    ...(hasAutocompleteValue(state) ? { value: empty, valueReason: 'clear' as const } : {}),
    inputValue: '',
    query: '',
    focus: 'input',
  };
}

/**
 * Decides what the adapter does after an event: the open change, the highlight, the value, the text and the
 * query. Pure: it reads the state and nothing else.
 *
 * - A press, typing or an arrow key opens the list; a disabled or read-only Autocomplete never opens.
 * - Typing sets the text and the query and highlights the first enabled option with auto highlight, or drops a
 *   highlight the query hides. By `requireSelection` and `multiple`, an emptied text clears a single value and
 *   the text with `requireSelection` off is the value.
 * - Choosing an option sets the text to its label and closes (single), or toggles it, empties the text and stays
 *   open (`multiple`).
 * - A close without a choice puts the label of the value back (single, `requireSelection`), empties the text
 *   (`multiple`) or leaves it (free text); with `keepTextOnClose` it always leaves it.
 *
 * @param state - The state, from `createAutocompleteState`.
 * @param event - The event a handler sent.
 * @returns What to do, or `null` when nothing changes.
 */
export function transitionAutocomplete<T>(
  state: AutocompleteState<T>,
  event: AutocompleteEvent,
): AutocompleteTransition<T> | null {
  switch (event.type) {
    case 'INPUT.PRESS':
      return press(state);
    case 'INPUT.OPEN':
      return openByKey(state, event.initial);
    case 'INPUT.CHANGE':
      return type(state, event.value);
    case 'LIST.MOVE':
      return state.open ? { highlight: event.key, reveal: true } : null;
    case 'OPTION.POINTER_MOVE':
      return pointerMove(state, event.key);
    case 'OPTION.CLICK':
      return choose(state, findItem(state, event.key));
    case 'LIST.CHOOSE':
      return choose(state, findItem(state, state.highlighted));
    case 'LIST.DISMISS':
      return dismiss(state, event);
    case 'CLEAR.CLICK':
      return clear(state);
  }
}
