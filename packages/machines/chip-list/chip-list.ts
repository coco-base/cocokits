import { getFormFieldControlProps, groupLabelledBy, isFilledText, type FormFieldControlContext } from '../form-field';
import { chipListAnatomy } from './chip-list.anatomy';
import type {
  ChipListChipFacts,
  ChipListEntry,
  ChipListFocusTarget,
  ChipListKeyEvent,
  ChipListParts,
  ChipListProps,
  ChipListRootProps,
  ChipListValue,
} from './chip-list.types';

/** The text of an entry: the string itself, or the `value` of an item object. */
const textOf = (entry: ChipListEntry): string => (typeof entry === 'string' ? entry : entry.value);

/**
 * The facts of one chip from its entry. A string is a removable chip with no options; an item object defaults
 * `removable` to `true`, `disabled` to `false` and is selectable only with `selected` set.
 *
 * @param entry - A string or an item object.
 * @param listDisabled - Whether the list disables every chip (the list is disabled or read-only).
 * @returns The facts to give the Chip.
 */
export function getChipListChipFacts(entry: ChipListEntry, listDisabled = false): ChipListChipFacts {
  if (typeof entry === 'string') return { value: entry, removable: true, disabled: listDisabled, selected: undefined };
  return {
    value: entry.value,
    removable: entry.removable !== false,
    disabled: listDisabled || entry.disabled === true,
    selected: entry.selected,
  };
}

/** Whether a chip holds a focus stop: its remove button or its toggle, while it is enabled. */
function isFocusable(entry: ChipListEntry): boolean {
  const chip = getChipListChipFacts(entry);
  return !chip.disabled && (chip.removable || chip.selected !== undefined);
}

/**
 * Splits a text by the delimiter. It uses `String.prototype.split`, which neither reads nor writes the `lastIndex`
 * of a RegExp, so a reused instance with the `g` or `y` flag gives the same result every time.
 *
 * @param text - The text to split; the pieces are not trimmed.
 * @param delimiter - A string or a RegExp; not set or an empty string means no splitting.
 * @returns The pieces; one piece (the text) when the delimiter is not set or empty.
 */
export function splitChipListText(text: string, delimiter: string | RegExp | undefined): readonly string[] {
  return delimiter === undefined || delimiter === '' ? [text] : text.split(delimiter);
}

/**
 * Whether the list holds as many entries as `max` allows or more.
 *
 * @param value - The current entries.
 * @param max - The largest number of entries the user may add; `undefined` means no limit.
 * @returns `true` when the user may add no more.
 */
export function isChipListFull(value: readonly ChipListEntry[], max: number | undefined): boolean {
  return max !== undefined && value.length >= max;
}

/** Whether two entries are the same: equal texts, or items with equal fields, the extra ones too. */
function isSameEntry(a: ChipListEntry, b: ChipListEntry): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  const [left, right] = [new Map(Object.entries(a)), new Map(Object.entries(b))];
  return [...left.keys(), ...right.keys()].every((key) => Object.is(left.get(key), right.get(key)));
}

/**
 * Whether two lists hold the same entries in the same order, also when the arrays or the items are copies.
 *
 * @param a - One list.
 * @param b - The other list.
 * @returns `true` when both have the same length and every entry is the same, field by field.
 */
export function isSameChipListValue(a: readonly ChipListEntry[], b: readonly ChipListEntry[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((entry, index) => {
    const other = b[index];
    return other !== undefined && isSameEntry(entry, other);
  });
}

/**
 * Adds a typed text to a list of entries. Pure: it never changes the list it gets.
 *
 * @typeParam T - The entry type of the list.
 * @param value - The current entries.
 * @param text - The text the user confirmed. It is trimmed.
 * @param max - The largest number of entries the user may add; `undefined` means no limit.
 * @returns The list with the text, as a string, at the end; the same list, unchanged, when the trimmed text is
 * empty, already the value of an entry, or the list is full (compare by reference to know whether anything
 * changed).
 */
export function addChipListValue<T extends ChipListEntry>(
  value: readonly T[],
  text: string,
  max?: number,
): ChipListValue<T> {
  const trimmed = text.trim();
  if (trimmed === '' || isChipListFull(value, max) || value.some((entry) => textOf(entry) === trimmed)) return value;
  return [...value, trimmed];
}

/**
 * Removes the entry at one position. Pure: it never changes the list it gets. Only that position goes, so with
 * two equal values the other one stays. An entry that is not removable or is disabled stays.
 *
 * @typeParam T - The entry type of the list.
 * @param value - The current entries.
 * @param index - The position of the chip whose remove button was activated.
 * @returns The list without that entry; the same list, unchanged, when `index` is not a position in it or the
 * entry cannot be removed.
 */
export function removeChipListValue<T extends ChipListEntry>(value: readonly T[], index: number): readonly T[] {
  const entry = Number.isInteger(index) ? value[index] : undefined;
  if (entry === undefined) return value;
  const chip = getChipListChipFacts(entry);
  return chip.removable && !chip.disabled ? value.filter((_, i) => i !== index) : value;
}

/**
 * Toggles the membership of one suggestion in a list: an entry whose text is the choice is removed, else the
 * choice is added at the end. Pure: it never changes the list it gets. A hosted Autocomplete uses it for each
 * option the user chooses. The removal and the add follow {@link removeChipListValue} and
 * {@link addChipListValue}.
 *
 * @typeParam T - The entry type of the list.
 * @param value - The current entries.
 * @param choice - The value of the chosen option; an entry is the choice when its text equals it.
 * @param max - The largest number of entries the user may add; `undefined` means no limit.
 * @returns The new list and the reason to report, `'add'` or `'remove'`. The list is the same list (compare by
 * reference) when nothing changed: a full list, an empty choice, or an entry that is not removable or is
 * disabled.
 */
export function toggleChipListChoice<T extends ChipListEntry>(
  value: readonly T[],
  choice: string,
  max?: number,
): { readonly value: ChipListValue<T>; readonly reason: 'add' | 'remove' } {
  const index = value.findIndex((entry) => textOf(entry) === choice);
  return index < 0
    ? { value: addChipListValue(value, choice, max), reason: 'add' }
    : { value: removeChipListValue(value, index), reason: 'remove' };
}

/**
 * Toggles the `selected` of the entry at one position. Pure: it never changes the list it gets.
 *
 * @typeParam T - The entry type of the list; a subtype of {@link ChipListItem} keeps its extra fields.
 * @param value - The current entries.
 * @param index - The position of the selectable chip that was pressed.
 * @returns The list with that item replaced by a copy with `selected` flipped; the same list, unchanged, when
 * `index` is not a position, or the entry is a string, not selectable or disabled.
 */
export function toggleChipListItem<T extends ChipListEntry>(value: readonly T[], index: number): readonly T[] {
  const entry: ChipListEntry | undefined = Number.isInteger(index) ? value[index] : undefined;
  if (entry === undefined || typeof entry === 'string') return value;
  if (entry.selected === undefined || entry.disabled === true) return value;
  // The copy of an item of the subtype `T` keeps every field it has, so it is still a `T`.
  return value.map((candidate, i) => (i === index ? ({ ...entry, selected: !entry.selected } as T) : candidate));
}

const hasModifier = (event: ChipListKeyEvent): boolean =>
  event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;

const isComposing = (event: ChipListKeyEvent): boolean => event.isComposing === true || event.keyCode === 229;

/**
 * Where Backspace in the text box sends focus: the last chip that holds a focus stop, but only while the text
 * box is empty, and not during an IME composition or with a modifier.
 *
 * @param event - The keydown in the text box.
 * @param draft - The text in the text box.
 * @param value - The current entries.
 * @returns The position of the chip to focus, or `null` when the key does nothing (the browser deletes a
 * character as usual).
 */
export function getChipListBackspaceTarget(
  event: ChipListKeyEvent,
  draft: string,
  value: readonly ChipListEntry[],
): number | null {
  if (event.key !== 'Backspace' || draft !== '' || isComposing(event) || hasModifier(event)) return null;
  const last = value.findLastIndex(isFocusable);
  return last < 0 ? null : last;
}

/**
 * What Backspace or Delete does on a focused chip: removes it. `null` for any other key, an IME composition or
 * a modifier.
 *
 * @param event - The keydown on a chip.
 * @returns The key that removes the chip, or `null`.
 */
export function getChipListRemoveKey(event: ChipListKeyEvent): 'Backspace' | 'Delete' | null {
  if (isComposing(event) || hasModifier(event)) return null;
  return event.key === 'Backspace' || event.key === 'Delete' ? event.key : null;
}

/**
 * Where focus goes after Backspace or Delete removes a chip: Backspace to the previous chip that holds a focus
 * stop, Delete to the next one, else the text box.
 *
 * @param value - The entries before the removal.
 * @param index - The position of the chip that is removed.
 * @param key - The key that removes it.
 * @returns A position in the list after the removal, or `'input'`.
 */
export function getChipListFocusAfterRemove(
  value: readonly ChipListEntry[],
  index: number,
  key: 'Backspace' | 'Delete',
): ChipListFocusTarget {
  if (key === 'Backspace') {
    const before = value.slice(0, Math.max(index, 0)).findLastIndex(isFocusable);
    return before < 0 ? 'input' : before;
  }
  const after = value.findIndex((entry, i) => i > index && isFocusable(entry));
  return after < 0 ? 'input' : after - 1;
}

/**
 * Whether a keydown in the text box adds the typed text: Enter, with no Shift, Ctrl, Alt or Meta, and not while an
 * IME composition runs.
 *
 * @param event - The keydown.
 * @returns `true` when the key adds the text.
 */
export function isChipListAddKey(event: ChipListKeyEvent): boolean {
  const composing = event.isComposing === true || event.keyCode === 229;
  const modified = event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
  return event.key === 'Enter' && !composing && !modified;
}

/** What the root of a full list carries in place of the text box: the name, the description and a place for the focus. */
function getGroupProps(
  state: ChipListProps,
  described: string | undefined,
  field: FormFieldControlContext | undefined,
): Omit<ChipListRootProps, 'class'> {
  return {
    role: 'group',
    tabindex: -1,
    'aria-label': state.ariaLabel === '' ? undefined : state.ariaLabel,
    'aria-labelledby': groupLabelledBy(state, field),
    'aria-describedby': described,
  };
}

/**
 * Computes the props of every Chip list part and the state it reports to its field. Pure: no DOM, same result on
 * the server and the client. The ten facts go to the root (the box); the input gets the id, the description, the
 * gated `aria-invalid`, native `disabled` and `readonly` and `aria-required`; `name` and the native `required`
 * go to the hidden inputs only (`formInput`), so an empty text box never blocks a submit while chips exist.
 *
 * @param state - The author's props and the tracked facts.
 * @param field - What the enclosing FormField gives the list; leave it out outside a field.
 * @returns The root, input and hidden-input props, and the control state for the field.
 */
export function getChipListProps(state: ChipListProps, field?: FormFieldControlContext): ChipListParts {
  const draft = state.draft ?? '';
  const filled = state.value.length > 0 || isFilledText(draft);
  const { root: control, control: reported } = getFormFieldControlProps({ ...state, filled }, field);
  const {
    id,
    name,
    disabled,
    readonly,
    required,
    'aria-invalid': ariaInvalid,
    'aria-describedby': described,
    ...facts
  } = control;
  const chipDisabled = reported.disabled === true || reported.readOnly === true;
  const full = isChipListFull(state.value, state.max);
  return {
    root: { class: chipListAnatomy.classes.root, ...facts, ...(full ? getGroupProps(state, described, field) : {}) },
    input: {
      class: chipListAnatomy.classes.input,
      type: 'text',
      id,
      autocomplete: 'off',
      form: state.form,
      placeholder: state.placeholder === '' ? undefined : state.placeholder,
      disabled,
      readonly,
      'aria-required': required ? 'true' : undefined,
      'aria-invalid': ariaInvalid,
      'aria-describedby': described,
    },
    formInput: { name, disabled, required, values: state.value.map(textOf) },
    chip: (entry) => getChipListChipFacts(entry, chipDisabled),
    full,
    chipDisabled,
    // The Label has no text box to point at then: it names the root.
    control: full ? { ...reported, id: undefined, group: true } : reported,
  };
}
