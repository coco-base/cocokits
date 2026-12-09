import { chipAnatomy } from '@cocokits/machines/chip';
import {
  addChipListValue,
  splitChipListText,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import { hasAccessibleName } from '@cocokits/utils';
import type { CckChip } from '@cocokits/angular/chip';

const chipSelector = '.' + chipAnatomy.classes.root;
const removeSelector = '.' + chipAnatomy.classes.remove;

/** The chips of a list, in the order of the document: the direct children of the list with the chip class. */
export function chipElements(host: HTMLElement): Element[] {
  return Array.from(host.children).filter((child) => child.matches(chipSelector));
}

/** The position of the chip that holds the event target, or -1. */
export function chipIndexOf(host: HTMLElement, target: EventTarget | null): number {
  const chip = target instanceof Element ? target.closest(chipSelector) : null;
  return chip === null ? -1 : chipElements(host).indexOf(chip);
}

/** The element of a chip that takes focus: its first enabled button, the toggle or the remove button. */
export function chipStopOf(host: HTMLElement, index: number): HTMLElement | null {
  return chipElements(host).at(index)?.querySelector<HTMLElement>('button:not(:disabled)') ?? null;
}

/** The facts of the written chips as rendered, in the shape of entries, for the keys. */
export function writtenChipFacts(chips: readonly CckChip[], listDisabled: boolean): readonly ChipListEntry[] {
  return chips.map((chip) => ({
    value: '',
    removable: chip.removable(),
    disabled: chip.disabled() || listDisabled,
    selected: chip.selected(),
  }));
}

/**
 * Whether an input event is the user typing the delimiter: an `insertText` outside a composition whose `data` holds it.
 * A paste, a drop, an undo and a deletion are never split.
 */
export function isTypedDelimiter(event: Event, delimiter: string | RegExp | undefined): boolean {
  const { data, inputType, isComposing } = event as InputEvent;
  return (
    !!delimiter &&
    inputType === 'insertText' &&
    !isComposing &&
    typeof data === 'string' &&
    splitChipListText(data, delimiter).length > 1
  );
}

/** The pieces of a pasted text: split by the delimiter, line breaks taken out of each, as a text input does. */
export function pastedPieces(text: string, delimiter: string | RegExp | undefined): string[] {
  return splitChipListText(text, delimiter).map((piece) => piece.replace(/[\r\n]+/g, ''));
}

/**
 * Moves the focus to the text box when the focused remove button goes away: its position is no longer in the value, or
 * the list turned read-only. Runs before the view updates, while the button is still in the document.
 */
export function focusInputWhenRemoveGoes(
  host: HTMLElement,
  input: HTMLElement,
  state: { readonly length: number; readonly disabled?: boolean | undefined; readonly readOnly?: boolean | undefined },
): void {
  const active = host.ownerDocument.activeElement;
  const position = active?.matches(removeSelector)
    ? Array.from(host.querySelectorAll(removeSelector)).indexOf(active)
    : -1;
  if (position >= 0 && !state.disabled && (state.readOnly || position >= state.length)) input.focus();
}

/** Warns when written chips and values differ; the caller runs it in development, after a render has settled. Returns whether it warned. */
export function warnChipCount(values: number, chips: number): boolean {
  if (chips === 0 || chips === values) return false;
  console.warn(
    `CocoKits: a Chip list has ${String(values)} values and ${String(chips)} chips. Write one chip per value, in the same order, and bind the value.`,
  );
  return true;
}

/** Warns in development when the text box has no accessible name. */
export function warnWithoutName(input: HTMLElement, inField: boolean): void {
  if (hasAccessibleName(input)) return;
  const fix = inField
    ? 'Add a <label cckLabel> with text to the FormField, or an aria-label or an aria-labelledby that points to an element with text.'
    : 'Add an aria-label or an aria-labelledby that points to an element with text.';
  console.warn(`CocoKits: a Chip list${inField ? ' in a FormField' : ''} has no accessible name. ${fix}`);
}

/** Adds each piece by the add rule, in order, until the list is full; the same list when nothing was added. */
export function addPieces<T extends ChipListEntry>(
  value: ChipListValue<T>,
  pieces: readonly string[],
  max: number | undefined,
): ChipListValue<T> {
  return pieces.reduce<ChipListValue<T>>((list, piece) => addChipListValue(list, piece, max), value);
}
