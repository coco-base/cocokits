import { isSameValue, isSelectItemVisible, selectedValues, type SelectItem } from '../select';
import type {
  AutocompleteEvent,
  AutocompleteInitialHighlight,
  AutocompleteOpenReason,
  AutocompleteState,
  AutocompleteTransition,
} from './autocomplete.types';
import {
  autocompleteOptionText,
  autocompleteStateText,
  firstEnabled,
  hasAutocompleteValue,
  selectedOrEdge,
  typedOption,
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

/** The value a typed text stands for, when it changes the value: `null` for an emptied text, the text unless `requireSelection`. */
function typedValue<T>(
  state: AutocompleteState<T>,
  text: string,
): Pick<AutocompleteTransition<T>, 'value' | 'valueReason' | 'typed'> {
  if (state.multiple === true) return {};
  const next = text === '' ? null : state.requireSelection === true ? undefined : text;
  if (next === undefined) return {};
  // Two texts are compared as texts: the comparison of the author knows only the values of options.
  const same = next === null ? !hasAutocompleteValue(state) : (state.value as unknown) === next;
  const typed = { typed: next === null ? [] : [next] };
  return same ? typed : { value: next, valueReason: 'input', ...typed };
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

/** Whether two texts are the same, without regard to case and to spaces around them. */
const sameText = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The text a close leaves in the input: as it is, or `''` with `multiple`. With `requireSelection` a text that names
 * no option stays with `multiple` too, so the app can show an error; Escape empties it. A lock keeps every text.
 */
function closedText<T>(
  state: AutocompleteState<T>,
  reason: AutocompleteOpenReason,
): Pick<AutocompleteTransition<T>, 'inputValue'> {
  if (state.keepTextOnClose === true || state.multiple !== true || reason === 'disabled') return {};
  const refused =
    state.requireSelection === true && reason !== 'escape' && !typedOption(state, state.inputValue.trim());
  return refused ? {} : { inputValue: '' };
}

function closedBy<T>(state: AutocompleteState<T>, reason: AutocompleteOpenReason): AutocompleteTransition<T> {
  return { open: { open: false, reason }, highlight: null, query: state.query ?? '', ...closedText(state, reason) };
}

/** With `requireSelection`, a typed text that is not the text of the single value takes the value away and stays. */
function refusedText<T>(state: AutocompleteState<T>): AutocompleteTransition<T> {
  if (state.requireSelection !== true || state.multiple === true || state.keepTextOnClose === true) return {};
  if ((state.query ?? '') === '' || !hasAutocompleteValue(state)) return {};
  if (sameText(state.inputValue, autocompleteStateText(state))) return {};
  return { value: null, valueReason: 'input', inputValue: state.inputValue };
}

/** What a `multiple` value becomes with the option a typed text names, else with the text itself. */
function added<T>(
  state: AutocompleteState<T>,
  option: SelectItem<T> | undefined,
  text: string,
): AutocompleteTransition<T> {
  const current = selectedValues(state);
  if (option) {
    if (current.some((selected) => isSameValue(state, selected, option.value))) return {};
    return { value: [...current, option.value], valueReason: 'input' };
  }
  if (state.requireSelection === true || current.some((selected) => (selected as unknown) === text)) return {};
  return { value: [...current, text], valueReason: 'input', typed: [...(state.typed ?? []), text] };
}

/**
 * What the typed text becomes when the user leaves the input or presses Enter: the option it names, else the text
 * itself unless `requireSelection`. A single typed text is the value already, from the typing.
 */
function acceptedText<T>(state: AutocompleteState<T>): AutocompleteTransition<T> {
  const text = state.inputValue.trim();
  if (state.keepTextOnClose === true || (state.query ?? '') === '') return {};
  const option = text === '' ? undefined : typedOption(state, text);
  if (state.multiple === true) return text === '' ? {} : added(state, option, text);
  if (!option) return refusedText(state);
  const same = hasAutocompleteValue(state) && isSameValue(state, state.value as T, option.value);
  return {
    ...(same ? {} : { value: option.value, valueReason: 'input' as const }),
    inputValue: autocompleteOptionText(state, option.value),
    ...forgetTyped(state),
  };
}

function dismiss<T>(state: AutocompleteState<T>, event: Dismiss): AutocompleteTransition<T> | null {
  if (!state.open) return null;
  const closed = closedBy(state, event.reason);
  // The user did not leave the input: a lock takes nothing over.
  if (event.reason === 'disabled') return closed;
  // Escape takes no option over.
  return {
    ...closed,
    ...(event.reason === 'escape' ? refusedText(state) : acceptedText(state)),
  };
}

/** Drops the typed text of a single value that something else replaces. */
const forgetTyped = <T>(state: AutocompleteState<T>): Pick<AutocompleteTransition<T>, 'typed'> =>
  state.typed?.length ? { typed: [] } : {};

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
    query: state.query ?? '',
    inputValue: autocompleteOptionText(state, item.value),
    ...forgetTyped(state),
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
    ...forgetTyped(state),
    focus: 'input',
  };
}

/**
 * Decides what the adapter does after an event: the open change, the highlight, the value, the text and the
 * query. Pure: it reads the state and nothing else.
 *
 * - A press, typing or an arrow key opens the list; a disabled or read-only Autocomplete never opens.
 * - Typing sets the text and the query and highlights the first enabled option with auto highlight, or drops a
 *   highlight the query hides. An emptied text clears a single value, and a typed text is the single value unless
 *   `requireSelection`.
 * - Choosing an option sets the text to its label and closes (single), or toggles it, empties the text and stays
 *   open (`multiple`).
 * - Leaving the input, or Enter with no highlight, takes the typed text over: an enabled option with that text,
 *   without regard to case, else the text itself unless `requireSelection`. With `multiple` it is added to the list.
 * - With `requireSelection`, a close with a typed text that is not the text of the value makes a single value `null`.
 * - A close without a choice leaves the text (single) or empties it (`multiple`). With `requireSelection` and
 *   `multiple`, a text that names no option stays, except on Escape. `keepTextOnClose` always leaves it.
 * - A close keeps the query, so the options stay as they are until the list is out of the document.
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
