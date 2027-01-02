import { onBeforeUnmount, shallowRef, watch, type Ref, type ShallowRef } from 'vue';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  getInitialFieldValue,
  validateField,
  type MessageDialogField,
  type MessageDialogFieldState,
} from '@cocokits/machines/message-dialog';

/** What a field with chips gives its dialog: its text box stands after the chips and can hold a text that is no value yet. */
export interface PromptChipsHandle {
  /** The value for the confirm press, with the text of the text box. */
  readonly complete: () => MessageDialogFieldState;
  /** Whether a confirm press would now give another value than the last one did. */
  readonly isEdited: () => boolean;
  /** Moves the focus to the text box and scrolls the dialog to it. */
  readonly focus: () => void;
  /** The dialog opens again while its field is still there: a text in the text box is gone. */
  readonly reset: () => void;
}

/** What the control of a Prompt gives its dialog, for every field type. */
export interface PromptControlHandle {
  /** The value for the confirm press, from the value the dialog holds. */
  readonly complete: (value: MessageDialogFieldState) => MessageDialogFieldState;
  /** Whether a confirm press would now give another value than the last one did; `undefined` for a field without chips. */
  readonly isEdited: () => boolean | undefined;
  /** Moves the focus to the text box after the chips, else to the first control the user can reach in the form. */
  readonly focus: (form: HTMLElement) => void;
  /** The dialog opens again while its field is still there: a text in the text box after the chips is gone. */
  readonly reset: () => void;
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
  /** The control of the field. */
  readonly controlRef: ShallowRef<PromptControlHandle | null>;
  /** The user changed the value: the error leaves, unless it is the very value that the confirm press checked. */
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
  const controlRef = shallowRef<PromptControlHandle | null>(null);
  // The last confirm press of this opening, and whether the value differs from its one: then its verdict is ignored.
  let asked: { readonly answer: MessageDialogFieldState } | null = null;
  let edited = false;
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
        asked = null;
        controlRef.value?.reset();
      }
      opened = true;
    },
    { immediate: true, flush: 'sync' },
  );

  function change(next: MessageDialogFieldState): void {
    value.value = next;
    edited = next !== asked?.answer;
    if (edited) error.value = null;
  }

  function fail(text: string): void {
    error.value = text;
    const form = formRef.value;
    // The answer of `validate` can come when the user is somewhere else.
    if (form) moveFocusInFrame(form, () => controlRef.value?.focus(form));
  }

  function submit(): void {
    const current = field();
    if (!current || running || answered()) return;
    const answer = controlRef.value?.complete(value.value) ?? value.value;
    const press = (asked = { answer });
    edited = false;
    const verdict = validateField(current, answer, requiredText());
    if (typeof verdict === 'string') {
      fail(verdict);
      return;
    }
    if (verdict === null) {
      give(answer);
      return;
    }
    running = true;
    pending.value = true;
    // The rejection is not caught: it reaches the page as an unhandled rejection, with the dialog still open.
    void verdict.then(
      (text) => {
        if (!alive || press !== asked) return;
        running = false;
        pending.value = false;
        // A text in the text box is part of the value, so only the chips know whether it differs.
        if ((controlRef.value?.isEdited() ?? edited) || answered()) return;
        if (text) fail(text);
        else give(answer);
      },
      (reason: unknown) => {
        if (alive && press === asked) {
          running = false;
          pending.value = false;
        }
        throw reason;
      },
    );
  }

  return { value, error, pending, formRef, controlRef, change, submit };
}
