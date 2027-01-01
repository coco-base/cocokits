import type { AutocompleteOptionConfig } from '../autocomplete';
import type { MessageDialogOption } from './message-dialog.types';

/** One chosen value of a `multiple` autocomplete field, as the Chip list of the Prompt shows it. */
export interface MessageDialogChip {
  /** The entry of the Chip list, unique in the list: the key of an option or a value, or the typed text itself. */
  readonly key: string;
  /** The text of the chip. */
  readonly label: string;
}

type Options = readonly MessageDialogOption<unknown>[];
type Values = readonly unknown[];

// A private-use character: nobody types it, so no key with it is ever a typed text.
const KEY_MARK = '\uE000';

const sameText = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The text that stands for an option in the Chip list, whose entries are texts: an option value can be anything and
 * two options can have the same label, so the key is its position.
 *
 * @param index - The position of the option.
 * @returns The key.
 */
export function getOptionKey(index: number): string {
  return `${KEY_MARK}${String(index)}`;
}

/**
 * The chips of the values of a `multiple` autocomplete field. A text that is no option is its own key and label. Any
 * other value that is no option, and a text that stands there again, has its position as the key: two values can read
 * the same.
 *
 * @param options - The options of the field.
 * @param value - The values the field holds.
 * @returns One chip per value, in the order of the values.
 */
export function getFieldChips(options: Options, value: Values): readonly MessageDialogChip[] {
  const taken = new Set<string>();
  return value.map((item, position) => {
    const index = options.findIndex((option) => Object.is(option.value, item));
    const own = index >= 0 ? getOptionKey(index) : item;
    const key = typeof own === 'string' && !taken.has(own) ? own : `${KEY_MARK}v${String(position)}`;
    taken.add(key);
    return { key, label: options[index]?.label ?? String(item) };
  });
}

/** Whether two lists hold the same values in the same order. */
const sameValues = (a: Values, b: Values): boolean =>
  a.length === b.length && a.every((item, index) => Object.is(item, b[index]));

const withValue = (value: Values, item: unknown): Values =>
  value.some((held) => Object.is(held, item)) ? value : [...value, item];

/**
 * The options of an autocomplete field as the app-wide config of the Autocomplete wants them. The function of the app is
 * asked here, with the value and the label: the Prompt gives each option its own `disabled`, and with `multiple` the
 * Autocomplete knows only keys.
 *
 * @param options - The options of the field, in the order the keys of {@link getOptionKey} count.
 * @param optionConfig - The `optionConfig` of the merged config of the Autocomplete; `undefined` when the app sets none.
 * @returns The options in the same order. One that the config disables is a copy with `disabled`; one that the field
 * itself disables stays disabled, and the function is not asked about it.
 */
export function getChipOptions(options: Options, optionConfig: unknown): Options {
  const ask = optionConfig as AutocompleteOptionConfig<unknown> | undefined;
  return options.map((option) => {
    const { value, label } = option;
    return option.disabled !== true && ask?.({ value, label }).disabled === true
      ? { ...option, disabled: true }
      : option;
  });
}

/**
 * The values with a typed text at the end, as the single autocomplete field takes a text: the enabled option it names,
 * without regard to case, else the text itself unless `requireSelection`. A value is taken once.
 *
 * @param options - The options of the field, from {@link getChipOptions}.
 * @param value - The values the field holds.
 * @param text - The text of the text box; spaces around it do not count, and an empty text adds nothing.
 * @param requireSelection - Whether the config of the Autocomplete takes options only.
 * @returns The new values, or `value` itself when the text adds nothing.
 */
export function addFieldText(options: Options, value: Values, text: string, requireSelection: boolean): Values {
  const typed = text.trim();
  if (typed === '') return value;
  // An option without a value is never named, as in the Autocomplete.
  const option = options.find(
    (item) => item.disabled !== true && item.value !== null && item.value !== undefined && sameText(item.label, typed),
  );
  if (!option && requireSelection) return value;
  return withValue(value, option ? option.value : typed);
}

/**
 * Whether an edit of a `multiple` autocomplete field changes what the last confirm press asked about: its error and its
 * `validate` then count no more. A typed text that becomes a chip changes nothing, because the press took it already.
 *
 * @param asked - The values of the last confirm press, with the text of the text box; `null` before the first.
 * @param now - The values a confirm press would give now.
 * @returns `true` when the two lists differ in a value or in the order; `false` before the first confirm press.
 */
export function isFieldEdited(asked: Values | null, now: Values): boolean {
  return asked !== null && !sameValues(asked, now);
}

/**
 * The values of the entries the Chip list reports: the other way round of {@link getFieldChips}. A new text goes
 * through {@link addFieldText}.
 *
 * @param options - The options of the field, from {@link getChipOptions}.
 * @param value - The values the field held before the change.
 * @param keys - The entries of the Chip list.
 * @param requireSelection - Whether the config of the Autocomplete takes options only.
 * @returns The values in the order of the entries, or `value` itself when nothing changed.
 */
export function readFieldChips(
  options: Options,
  value: Values,
  keys: readonly string[],
  requireSelection = false,
): Values {
  const before = getFieldChips(options, value);
  const next = [...new Set(keys)].reduce<Values>((values, key) => {
    const held = before.findIndex((chip) => chip.key === key);
    if (held >= 0) return [...values, value[held]];
    const option = options.find((_, index) => getOptionKey(index) === key);
    return option ? withValue(values, option.value) : addFieldText(options, values, key, requireSelection);
  }, []);
  return sameValues(next, value) ? value : next;
}
