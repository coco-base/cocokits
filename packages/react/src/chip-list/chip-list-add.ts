import {
  addChipListValue,
  isChipListFull,
  splitChipListText,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';

/** Runs the pieces, in order, through the add rule until the list is full. The list itself when nothing is added. */
export function addChipListPieces<T extends ChipListEntry>(
  value: ChipListValue<T>,
  pieces: readonly string[],
  max: number | undefined,
): ChipListValue<T> {
  let next = value;
  for (const piece of pieces) {
    if (isChipListFull(next, max)) break;
    next = addChipListValue(next, piece, max);
  }
  return next;
}

/** The pieces of a pasted text: split by the delimiter, with the line breaks taken out of each piece. */
export function getPastedPieces(text: string, delimiter: string | RegExp | undefined): readonly string[] {
  return splitChipListText(text, delimiter).map((piece) => piece.replace(/[\r\n]+/g, ''));
}

/**
 * Whether an `input` event of the text box is the user typing the delimiter: an `insertText` outside an IME
 * composition whose `data` holds it. A paste, a drop, an undo and a deletion never split.
 */
export function isTypedDelimiter(event: Event, delimiter: string | RegExp | undefined): boolean {
  const { inputType, data, isComposing } = event as Partial<InputEvent>;
  return (
    inputType === 'insertText' &&
    isComposing !== true &&
    typeof data === 'string' &&
    splitChipListText(data, delimiter).length > 1
  );
}
