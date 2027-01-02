import { nextTick, ref, type Ref, type ShallowRef } from 'vue';
import { watchTouchedReset } from '../internal/watch-touched-reset';
import type { ChipListProps } from './chip-list.types';

/** What {@link useChipListDraft} returns. */
export interface ChipListDraft {
  /** The text of the text box, which is no chip yet. */
  readonly draft: Ref<string>;
  /** Empties the draft and the text box at once. */
  readonly clearDraft: () => void;
  /** Writes the draft to the text box after the render. */
  readonly showDraftLater: () => void;
}

/**
 * The text that the user types into a Chip list. It goes when the app resets its form from code.
 *
 * @internal
 * @param props - The props of the list.
 * @param input - The text box, while it is mounted.
 * @param focused - Whether the focus is in the list.
 * @returns The draft and how to show it.
 */
export function useChipListDraft(
  props: Pick<ChipListProps, 'touched'>,
  input: Readonly<ShallowRef<HTMLInputElement | null>>,
  focused: Readonly<Ref<boolean>>,
): ChipListDraft {
  const draft = ref('');
  // The browser can show another text while the draft did not change.
  const showDraft = (): void => {
    if (input.value && input.value.value !== draft.value) input.value.value = draft.value;
  };
  const clearDraft = (): void => {
    draft.value = '';
    showDraft();
  };
  watchTouchedReset(
    () => props.touched,
    () => focused.value,
    clearDraft,
  );
  return { draft, clearDraft, showDraftLater: () => void nextTick(showDraft) };
}
