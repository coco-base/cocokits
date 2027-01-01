import type { MessageDialogOption } from './message-dialog.types';

/** One chosen value of a `multiple` autocomplete field, as the Chip list of the Prompt shows it. */
export interface MessageDialogChip {
  /** The entry of the Chip list: the key of an option, or the typed text itself. */
  readonly key: string;
  /** The text of the chip. */
  readonly label: string;
}

type Options = readonly MessageDialogOption<unknown>[];

// A private-use character: nobody types it, so the key of an option is never a typed text.
const OPTION_MARK = '\uE000';

const sameText = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The text that stands for an option in the Chip list, whose entries are texts: an option value can be anything and
 * two options can have the same label, so the key is its position.
 *
 * @param index - The position of the option.
 * @returns The key.
 */
export function getOptionKey(index: number): string {
  return `${OPTION_MARK}${String(index)}`;
}

/**
 * The chips of the values of a `multiple` autocomplete field. A value that is no option is a typed text, which is its
 * own key and label.
 *
 * @param options - The options of the field.
 * @param value - The values the field holds.
 * @returns One chip per value, in the order of the values.
 */
export function getFieldChips(options: Options, value: readonly unknown[]): readonly MessageDialogChip[] {
  return value.map((item) => {
    const index = options.findIndex((option) => Object.is(option.value, item));
    const option = options[index];
    return option ? { key: getOptionKey(index), label: option.label } : { key: String(item), label: String(item) };
  });
}

/**
 * The values of the entries the Chip list reports: the other way round of {@link getFieldChips}. A new text that names
 * an enabled option, without regard to case, gives that option, as the single autocomplete field does; a value is taken once.
 *
 * @param options - The options of the field.
 * @param value - The values the field held before the change.
 * @param keys - The entries of the Chip list.
 * @returns The values, in the order of the entries.
 */
export function readFieldChips(options: Options, value: readonly unknown[], keys: readonly string[]): unknown[] {
  const before = getFieldChips(options, value);
  const values = keys.map((key) => {
    const held = before.findIndex((chip) => chip.key === key);
    if (held >= 0) return value[held];
    const option =
      options.find((_, index) => getOptionKey(index) === key) ??
      options.find(({ label, disabled }) => disabled !== true && sameText(label, key));
    return option ? option.value : key;
  });
  return values.filter((item, index) => values.findIndex((other) => Object.is(other, item)) === index);
}
