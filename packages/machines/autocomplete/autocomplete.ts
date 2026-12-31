import { isFocused } from '@cocokits/cdk/focus';
import { dataAttr } from '@cocokits/utils';
import { getFormFieldControlProps, mergeDescribedBy, type FormFieldControlContext } from '../form-field';
import {
  getSelectOptionGroupProps,
  getSelectOptionProps,
  selectFormValues,
  selectItemId,
  selectOptionDescriptionId,
  selectOptionGroupLabelId,
  shownSelectKeys,
  visibleSelectItems,
} from '../select';
import { autocompleteAnatomy } from './autocomplete.anatomy';
import { createAutocompleteKeyDown } from './autocomplete-keyboard';
import { DEFAULT_AUTOCOMPLETE_LABELS, hasAutocompleteValue } from './autocomplete-values';
import type {
  AutocompleteEvent,
  AutocompleteContentProps,
  AutocompleteIds,
  AutocompleteInputProps,
  AutocompleteParts,
  AutocompleteState,
} from './autocomplete.types';

const { classes } = autocompleteAnatomy;

/**
 * Derives the ids of the Autocomplete parts that link to each other.
 *
 * @param id - The id of the Autocomplete, from the adapter.
 * @param controlId - The control id a Form field gives the input; leave it out outside a field.
 * @returns The input, list and validation message ids.
 */
export function autocompleteIds(id: string, controlId?: string): AutocompleteIds {
  return { input: controlId ?? `${id}-input`, content: `${id}-content`, validationMessage: `${id}-validation` };
}

/** A blur of the open input dismisses, except when the window lost focus or the focus moves into the list. */
function shouldDismissOnBlur<T>(state: AutocompleteState<T>, contentId: string, event: FocusEvent): boolean {
  type Node = { readonly id?: string; readonly parentElement?: Node | null } | null | undefined;
  if (!state.open || (event.target !== null && isFocused(event.target as Element))) return false;
  for (let node = event.relatedTarget as Node; node; node = node.parentElement) {
    if (node.id === contentId) return false;
  }
  return true;
}

/** The control facts: the author's, plus what a blocked submit adds (invalid, submitted, the message in the description). */
function controlProps<T>(state: AutocompleteState<T>, filled: boolean) {
  const own = { ...state, id: undefined, filled };
  if (state.blockedSubmit !== true) return own;
  return {
    ...own,
    invalid: true,
    submitted: true,
    ariaDescribedBy: mergeDescribedBy(state.ariaDescribedBy, autocompleteIds(state.id).validationMessage),
  };
}

/** The list is named by the author's own naming of the list, else by the input's: the label id, else `aria-label`, else the Label of the field. An empty name counts as not given. */
function listNaming<T>(
  state: AutocompleteState<T>,
  field?: FormFieldControlContext,
): Pick<AutocompleteContentProps, 'aria-labelledby' | 'aria-label'> {
  if (state.listLabelledBy) return { 'aria-labelledby': state.listLabelledBy };
  if (state.listAriaLabel) return { 'aria-label': state.listAriaLabel };
  if (state.labelledBy) return { 'aria-labelledby': state.labelledBy, 'aria-label': state.ariaLabel };
  return state.ariaLabel ? { 'aria-label': state.ariaLabel } : { 'aria-labelledby': field?.ids?.label };
}

/** Whether a mounted list has nothing to show. It stays so while it goes away. */
function isListHidden<T>(state: AutocompleteState<T>, empty: boolean): boolean {
  return (state.mounted ?? state.open) && empty && state.hasEmpty !== true;
}

function inputProps<T>(
  state: AutocompleteState<T>,
  send: (event: AutocompleteEvent) => void,
  root: ReturnType<typeof getFormFieldControlProps>['root'],
  ids: AutocompleteIds,
  shown: boolean,
): AutocompleteInputProps {
  const interactive = !root.disabled && !root.readonly;
  const active = shown ? state.items.find((item) => item.key === state.highlighted) : undefined;
  const visible = active !== undefined && shownSelectKeys(state).has(active.key);
  return {
    class: classes.input,
    id: ids.input,
    value: state.inputValue,
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-haspopup': 'listbox',
    'aria-expanded': shown ? 'true' : 'false',
    'aria-controls': (state.mounted ?? state.open) ? ids.content : undefined,
    'aria-activedescendant': visible ? selectItemId(state.id, active) : undefined,
    'aria-labelledby': state.labelledBy,
    'aria-label': state.ariaLabel,
    'aria-required': root.required ? 'true' : undefined,
    'aria-invalid': root['aria-invalid'],
    'aria-describedby': root['aria-describedby'],
    autocomplete: 'off',
    disabled: root.disabled,
    readOnly: root.readonly,
    'data-state': state.open ? 'open' : 'closed',
    'data-multiple': dataAttr(state.multiple),
    'data-disabled': root['data-disabled'],
    'data-readonly': root['data-readonly'],
    'data-required': root['data-required'],
    'data-invalid': root['data-invalid'],
    onInput: (event) => {
      if (interactive && !event.defaultPrevented) {
        send({ type: 'INPUT.CHANGE', value: (event.target as { value?: string } | null)?.value ?? '', event });
      }
    },
    onClick: (event) => {
      if (interactive && !event.defaultPrevented) send({ type: 'INPUT.PRESS', event });
    },
    onKeyDown: createAutocompleteKeyDown(state as AutocompleteState<unknown>, interactive, send),
    onBlur: (event) => {
      if (shouldDismissOnBlur(state, ids.content, event)) send({ type: 'LIST.DISMISS', reason: 'blur', event });
    },
  };
}

/**
 * Computes the props of every Autocomplete part and the state it reports to its field. Pure: no DOM, same result on
 * the server and the client. The handlers send events; they compute nothing while the props are computed. The
 * Autocomplete is the control of its Form field: the input takes the control id and the hint and error ids, and the
 * facts of the field and of the Autocomplete add up. The visible input has no `name`; the hidden inputs carry the
 * value. The root renders no element, so it has no props.
 *
 * @param state - The state, from `createAutocompleteState`.
 * @param send - Receives the events of the handlers; pass them to `transitionAutocomplete`.
 * @param field - What the enclosing Form field gives the Autocomplete; leave it out outside a field.
 * @returns The props of each part (a function for each option and option group) and the control state.
 */
export function getAutocompleteProps<T = string>(
  state: AutocompleteState<T>,
  send: (event: AutocompleteEvent) => void,
  field?: FormFieldControlContext,
): AutocompleteParts<T> {
  const filled = hasAutocompleteValue(state) || state.inputValue !== '';
  const { root, control } = getFormFieldControlProps(controlProps(state, filled), field);
  const ids = autocompleteIds(state.id, root.id);
  const empty = visibleSelectItems(state).length === 0;
  const shown = state.open && (!empty || state.hasEmpty === true);
  const interactive = !root.disabled && !root.readonly;
  const labels = state.labels ?? DEFAULT_AUTOCOMPLETE_LABELS;
  const shownKeys = shownSelectKeys(state);
  const listName = listNaming(state, field);
  return {
    input: inputProps(state, send, root, ids, shown),
    clear: {
      class: classes.clear,
      type: 'button',
      tabIndex: -1,
      'aria-label': labels.clear,
      hidden: filled ? undefined : true,
      disabled: interactive ? undefined : true,
      'data-disabled': dataAttr(!interactive),
      onMouseDown: (event) => {
        event.preventDefault();
      },
      onClick: (event) => {
        if (interactive && !event.defaultPrevented) send({ type: 'CLEAR.CLICK', event });
      },
    },
    content: {
      class: classes.content,
      id: ids.content,
      role: 'listbox',
      'aria-multiselectable': state.multiple ? 'true' : undefined,
      ...listName,
      hidden: isListHidden(state, empty) ? true : undefined,
      'data-state': state.open ? 'open' : 'closed',
      'data-multiple': dataAttr(state.multiple),
      'data-empty': dataAttr(empty),
      'data-side': state.side ?? 'bottom',
      'data-align': state.align ?? 'start',
      onMouseDown: (event) => {
        event.preventDefault();
      },
    },
    separator: { class: classes.separator, 'aria-hidden': 'true' },
    optionIndicator: { class: classes.optionIndicator, 'aria-hidden': 'true' },
    optionContent: { class: classes.optionContent },
    optionLeading: { class: classes.optionLeading, 'aria-hidden': 'true' },
    empty: { class: classes.empty, role: 'status' },
    optionDescription: (item) => ({
      class: classes.optionDescription,
      id: selectOptionDescriptionId(state.id, item),
    }),
    option: (item) => getSelectOptionProps(state, item, send, classes),
    optionGroup: (group) =>
      getSelectOptionGroupProps(state.id, group, state.filter === true ? shownKeys : undefined, classes),
    optionGroupLabel: (group) => ({
      class: classes.optionGroupLabel,
      id: selectOptionGroupLabelId(state.id, group.key),
    }),
    formInput: {
      name: root.name,
      disabled: root.disabled,
      required: root.required,
      values: selectFormValues(state),
    },
    validationMessage: { id: ids.validationMessage },
    control,
  };
}
