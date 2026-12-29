import { onBeforeUnmount, type ShallowRef } from 'vue';

/** What {@link useChipListFocus} reads. */
export interface ChipListFocusOptions {
  /** The text box; `null` while it is not mounted. */
  readonly input: Readonly<ShallowRef<HTMLInputElement | null>>;
  /** Whether the list is disabled, its text box and its chips with it. */
  readonly isDisabled: () => boolean;
}

/** What {@link useChipListFocus} returns. */
export interface ChipListFocus {
  /** Moves the focus to the text box. */
  readonly focusInput: () => void;
  /** Takes the focus out of a chip, or a part of one, that is about to leave the page. */
  readonly takeFocus: (part: Element) => void;
}

/** The element inside `part` that has the focus, also in a shadow root. */
function focusedIn(part: Element): HTMLElement | null {
  const { activeElement } = part.getRootNode() as Document | ShadowRoot;
  return activeElement instanceof HTMLElement && part.contains(activeElement) ? activeElement : null;
}

/**
 * Where the focus goes when the chip that has it leaves: to the text box, so the visit goes on. A text box that is
 * disabled takes nothing, and the visit ends with one blur.
 *
 * It acts before the element is removed, because the engines differ after that: Chromium sends a blur for a removed
 * element, which is no leave here, and Firefox and WebKit send none.
 *
 * @internal
 * @param options - The text box and whether the list is disabled.
 * @returns How to move the focus.
 */
export function useChipListFocus({ input, isDisabled }: ChipListFocusOptions): ChipListFocus {
  let isListLeaving = false;
  // It runs before the chips of the list unmount: a list that leaves must not focus its text box on the way.
  onBeforeUnmount(() => {
    isListLeaving = true;
  });

  const focusInput = (): void => {
    input.value?.focus();
  };
  return {
    focusInput,
    takeFocus: (part) => {
      // The end of a visit to a disabled list is told by `useFocusedFact`.
      if (isListLeaving || isDisabled() || !focusedIn(part)) return;
      focusInput();
      focusedIn(part)?.blur();
    },
  };
}
