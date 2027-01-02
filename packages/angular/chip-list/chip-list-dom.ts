import {
  afterEveryRender,
  afterNextRender,
  ApplicationRef,
  DestroyRef,
  inject,
  untracked,
  type Injector,
  type Signal,
} from '@angular/core';
import { chipAnatomy } from '@cocokits/machines/chip';
import {
  addChipListValue,
  getChipListBackspaceTarget,
  splitChipListText,
  toggleChipListItem,
  type ChipListEntry,
  type ChipListFocusTarget,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import { hasAccessibleName } from '@cocokits/utils';
import type { CckChip } from '@cocokits/angular/chip';

const chipSelector = '.' + chipAnatomy.classes.root;

/** The chips of a list, in the order of the document: the direct children of the list with the chip class. */
export function chipElements(host: HTMLElement): Element[] {
  return Array.from(host.children).filter((child) => child.matches(chipSelector));
}

/** The position of the chip that holds the event target, or -1. */
export function chipIndexOf(host: HTMLElement, target: EventTarget | null): number {
  const chip = target instanceof Element ? target.closest(chipSelector) : null;
  return chip === null ? -1 : chipElements(host).indexOf(chip);
}

/**
 * The selected state of the entry of a chip, or `undefined` when the entry has none. An effect that calls it runs again
 * when the entries or the written chips change, because both can give the chip another entry.
 */
export function selectedEntryOf(
  host: HTMLElement,
  entries: Signal<readonly ChipListEntry[]>,
  written: Signal<readonly CckChip[]>,
  chip: HTMLElement,
): boolean | undefined {
  written();
  const entry = entries()[chipElements(host).indexOf(chip)];
  return typeof entry === 'object' ? entry.selected : undefined;
}

/** The element of a chip that takes focus: its first enabled button, the toggle or the remove button. */
export function chipStopOf(host: HTMLElement, index: number): HTMLElement | null {
  return chipElements(host).at(index)?.querySelector<HTMLElement>('button:not(:disabled)') ?? null;
}

/**
 * Backspace with no text moves the focus to the last chip that takes it. The key comes from the text box, or from the
 * root of a full list.
 *
 * @returns Whether the key moved the focus.
 */
export function focusLastChip(
  host: HTMLElement,
  event: KeyboardEvent,
  text: string,
  rendered: readonly ChipListEntry[],
): boolean {
  const last = getChipListBackspaceTarget(event, text, rendered);
  if (last === null) return false;
  event.preventDefault();
  chipStopOf(host, last)?.focus();
  return true;
}

/** The list with the `selected` of one entry written; the same list when that entry cannot be toggled. */
export function selectEntry<T extends ChipListEntry>(
  value: readonly T[],
  index: number,
  selected: boolean,
): readonly T[] {
  const next = toggleChipListItem(value, index);
  if (next === value) return value;
  return next.map((entry, at) => (at === index && typeof entry === 'object' ? { ...entry, selected } : entry));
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
  if ((typeof ngDevMode !== 'undefined' && !ngDevMode) || hasAccessibleName(input)) return;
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

/** Renders the removal at once, so that the next key finds the focus there, and focuses a chip, or what `home` returns. */
export function focusAfterRender(
  injector: Injector,
  host: HTMLElement,
  home: () => HTMLElement | null,
  target: ChipListFocusTarget,
): void {
  afterNextRender(
    () => {
      const element = target === 'input' ? home() : chipStopOf(host, target);
      element?.focus();
    },
    { injector },
  );
  renderNow(injector);
}

/** Renders what is waiting. Without a zone the next key can come before that. */
export function renderNow(injector: Injector): void {
  injector.get(ApplicationRef).tick();
}

/**
 * Warns once, in development, when written chips and values do not match after a settled render. Call it in an
 * injection context.
 *
 * @param values - The values of the list.
 * @param written - The chips written inside the list.
 */
export function warnWrittenCount(values: Signal<readonly unknown[]>, written: Signal<readonly unknown[]>): void {
  if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
  let warned = false;
  afterEveryRender({
    read: () => {
      if (!warned) warned = warnChipCount(untracked(values).length, untracked(written).length);
    },
  });
}

/** What {@link watchChipFocus} hears: the focus events of the list. */
export interface ChipFocusWatch {
  focusIn(event: FocusEvent): void;
  focusOut(event: FocusEvent): void;
}

/**
 * Tells when the focus leaves a Chip list. It does not leave when it moves inside the list, or when the chip that has
 * it is removed and another chip or the text box takes it. Call it in an injection context.
 *
 * @param host - The list element.
 * @param takeFocus - Moves the focus to the text box. A disabled list has nothing that takes it.
 * @param leave - Called once when the focus left.
 */
export function watchChipFocus(host: HTMLElement, takeFocus: () => void, leave: () => void): ChipFocusWatch {
  /** The button of a chip that has the focus. */
  let held: Element | null = null;
  const holdsFocus = (): boolean => host.contains((host.getRootNode() as Document | ShadowRoot).activeElement);
  const destroyRef = inject(DestroyRef);

  /** Finds a new place for the focus of a button that is gone. */
  const moveOn = (): void => {
    if (held === null || held.isConnected) return;
    held = null;
    if (!holdsFocus()) takeFocus();
    if (!holdsFocus()) leave();
  };
  // Firefox and WebKit send no event for a removed element. The focus after a removal by key has moved before this.
  afterEveryRender({ read: moveOn });
  return {
    focusIn: (event) => {
      held = chipIndexOf(host, event.target) < 0 ? null : (event.target as Element);
    },
    focusOut: (event) => {
      const next = event.relatedTarget;
      if (next instanceof Node && host.contains(next)) return;
      const button = held;
      if (next !== null || button === null) {
        held = null;
        leave();
        return;
      }
      // Chromium sends the event of a removal while the button is still in the document: ask once the render is over.
      queueMicrotask(() => {
        if (held !== button || destroyRef.destroyed) return;
        if (!button.isConnected) {
          moveOn();
          return;
        }
        held = null;
        leave();
      });
    },
  };
}
