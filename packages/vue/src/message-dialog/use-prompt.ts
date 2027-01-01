import { onBeforeUnmount, shallowRef, watch, type Ref, type ShallowRef } from 'vue';
import { focusFirst, moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  getInitialFieldValue,
  validateField,
  type MessageDialogField,
  type MessageDialogFieldState,
} from '@cocokits/machines/message-dialog';

/**
 * Moves the focus to the control of the field: the text box of an Autocomplete, which chips can stand before, else the
 * first control the user can reach.
 *
 * @internal
 * @param form - The `form` of the field.
 */
export function focusField(form: HTMLElement): void {
  const textBox = form.querySelector<HTMLElement>('input[role="combobox"]');
  if (textBox) textBox.focus({ preventScroll: true });
  else focusFirst(form);
}

/** What the Prompt keeps while it is open. */
export interface PromptModel {
  readonly value: Ref<MessageDialogFieldState>;
  /** The text of the shown error, or `null`. */
  readonly error: Ref<string | null>;
  /** Whether a `validate` Promise runs. */
  readonly pending: Ref<boolean>;
  /** The `form` of the field, for the focus. */
  readonly formRef: ShallowRef<HTMLFormElement | null>;
  /** The user changed the value: the error leaves. */
  readonly change: (next: MessageDialogFieldState) => void;
  /** The confirm press: the rules of the confirm table. */
  readonly submit: () => void;
}

/**
 * The value, the error and the pending state of a Prompt, and its confirm press. The dialog closes only with a value
 * that passed `required` and `validate`.
 *
 * @internal
 * @param field - Reads the field of the Prompt; `undefined` for the other two dialogs.
 * @param open - Whether the dialog is open; the state starts again on every open.
 * @param requiredText - Reads the error of an empty required field.
 * @param give - Gives the answer: the value that passed.
 * @param answered - Whether the dialog already has its answer (a cancel, for one).
 * @returns The model.
 */
export function usePrompt(
  field: () => MessageDialogField<unknown> | undefined,
  open: Ref<boolean>,
  requiredText: () => string,
  give: (value: MessageDialogFieldState) => void,
  answered: () => boolean,
): PromptModel {
  const start = (): MessageDialogFieldState => {
    const current = field();
    return current ? getInitialFieldValue(current) : null;
  };
  const value = shallowRef<MessageDialogFieldState>(start());
  const error = shallowRef<string | null>(null);
  const pending = shallowRef(false);
  const formRef = shallowRef<HTMLFormElement | null>(null);
  // The version counts value changes: a verdict for an older value is ignored.
  let version = 0;
  let running = false;
  let alive = true;
  onBeforeUnmount(() => {
    alive = false;
  });

  // Every open starts from the start value. The first open already has it.
  let opened = false;
  watch(
    open,
    (isOpen) => {
      if (!isOpen) return;
      if (opened && field()) {
        value.value = start();
        error.value = null;
        pending.value = false;
        running = false;
        version += 1;
      }
      opened = true;
    },
    { immediate: true, flush: 'sync' },
  );

  function change(next: MessageDialogFieldState): void {
    version += 1;
    value.value = next;
    error.value = null;
  }

  function fail(text: string): void {
    error.value = text;
    const form = formRef.value;
    // The answer of `validate` can come when the user is somewhere else.
    if (form)
      moveFocusInFrame(form, () => {
        focusField(form);
      });
  }

  function submit(): void {
    const current = field();
    if (!current || running || answered()) return;
    const verdict = validateField(current, value.value, requiredText());
    if (typeof verdict === 'string') {
      fail(verdict);
      return;
    }
    if (verdict === null) {
      give(value.value);
      return;
    }
    running = true;
    pending.value = true;
    const started = version;
    const checked = value.value;
    // The rejection is not caught: it reaches the page as an unhandled rejection, with the dialog still open.
    void verdict.then(
      (text) => {
        running = false;
        if (!alive) return;
        pending.value = false;
        if (started !== version || answered()) return;
        if (text) fail(text);
        else give(checked);
      },
      (reason: unknown) => {
        running = false;
        if (alive) pending.value = false;
        throw reason;
      },
    );
  }

  return { value, error, pending, formRef, change, submit };
}
