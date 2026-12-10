import { onBeforeUnmount, watch, type Ref } from 'vue';
import type { MessageDialogType } from '@cocokits/machines/message-dialog';

/** The answer of a close without an answer, and of a cancel. The Confirm answers `false`, the others nothing. */
export const unansweredOf = (type: MessageDialogType): boolean | undefined => (type === 'confirm' ? false : undefined);

/** What {@link useAnswer} gives the view. */
export interface Answer {
  /** Gives the answer of this open period; the first one wins. It asks the parent to close. */
  readonly give: (value: unknown) => void;
  /** Whether this open period already has its answer. */
  readonly answered: () => boolean;
  /** The dialog has closed and the focus is back: reports the answer once. */
  readonly finish: () => void;
}

/**
 * The answer of one open period: given once by the user, or none (a navigation, or the dialog leaves the tree), and
 * reported once with `onClosed`, after the dialog has closed.
 *
 * @internal
 * @param type - Which dialog it is: it says what a close without an answer reports.
 * @param open - Whether the dialog is open.
 * @param requestClose - Asks the parent to close.
 * @param onClosed - Reports the answer.
 * @returns The three functions the view needs.
 */
export function useAnswer(
  type: MessageDialogType,
  open: Ref<boolean>,
  requestClose: () => void,
  onClosed: (result: unknown) => void,
): Answer {
  // The answer of this open period; `null` until the user gives one.
  let answer: { readonly value: unknown } | null = null;
  let active = false;
  let emitted = false;

  watch(
    open,
    (isOpen) => {
      if (!isOpen) return;
      answer = null;
      active = true;
      emitted = false;
    },
    { immediate: true, flush: 'sync' },
  );

  function give(value: unknown): void {
    if (answer) return;
    answer = { value };
    requestClose();
  }
  function finish(): void {
    if (!active || emitted) return;
    emitted = true;
    active = false;
    onClosed(answer ? answer.value : unansweredOf(type));
  }
  // A dialog that leaves the tree while open (the provider or the template form goes) closes without an answer.
  onBeforeUnmount(finish);

  return { give, answered: () => answer !== null, finish };
}
