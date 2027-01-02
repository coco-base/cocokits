'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { focusFirst, moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  getInitialFieldValue,
  validateField,
  type MessageDialogField,
  type MessageDialogFieldState,
} from '@cocokits/machines/message-dialog';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What a field with chips gives its dialog: its text box stands after the chips and can hold a text that is no value yet. */
export interface PromptChips {
  /** The value for the confirm press, with the text of the text box. */
  readonly complete: () => MessageDialogFieldState;
  /** Whether a confirm press would now give another value than the last one did. */
  readonly isEdited: () => boolean;
  /** Moves the focus to the text box and scrolls the dialog to it. */
  readonly focus: () => void;
  /** The dialog opens again while its field is still there: a text in the text box is gone. */
  readonly reset: () => void;
}

/**
 * Moves the focus to the control of the field: the text box after the chips, else the first control the user can reach.
 *
 * @param form - The `form` of the field.
 * @param chips - The handle of a field with chips.
 */
export function focusField(form: HTMLElement, chips: PromptChips | null): void {
  if (chips) chips.focus();
  else focusFirst(form);
}

/** What the Prompt keeps while it is open. */
export interface PromptModel {
  readonly value: MessageDialogFieldState;
  /** The text of the shown error, or `null`. */
  readonly error: string | null;
  /** Whether a `validate` Promise runs. */
  readonly pending: boolean;
  /** The `form` of the field, for the focus. */
  readonly formRef: RefObject<HTMLFormElement | null>;
  /** The handle of a field with chips, which sets it; `null` for every other field. */
  readonly chipsRef: RefObject<PromptChips | null>;
  /** The user changed the value: the error leaves, unless it is the very value that the confirm press checked. */
  readonly change: (next: MessageDialogFieldState) => void;
  /** The confirm press: the rules of the confirm table. */
  readonly submit: () => void;
}

/**
 * The value, the error and the pending state of a Prompt, and its confirm press. The dialog closes only with a value
 * that passed `required` and `validate`.
 *
 * @param field - The field of the Prompt; `undefined` for the other two dialogs.
 * @param open - Whether the dialog is open; the state starts again on every open.
 * @param requiredText - The error of an empty required field.
 * @param give - Gives the answer: the value that passed.
 * @param answered - Whether the dialog already has its answer (a cancel, for one).
 * @returns The model.
 */
export function usePrompt(
  field: MessageDialogField<unknown> | undefined,
  open: boolean,
  requiredText: string,
  give: (value: MessageDialogFieldState) => void,
  answered: () => boolean,
): PromptModel {
  const [value, setValue] = useState<MessageDialogFieldState>(() => (field ? getInitialFieldValue(field) : null));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const chipsRef = useRef<PromptChips | null>(null);
  // The last confirm press of this opening, and whether the value differs from its one: then its verdict is ignored.
  const asked = useRef<{ readonly answer: MessageDialogFieldState } | null>(null);
  const edited = useRef(false);
  const running = useRef(false);
  const alive = useRef(true);
  const latest = useRef({ field, requiredText, give, answered });
  useIsomorphicLayoutEffect(() => {
    latest.current = { field, requiredText, give, answered };
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Every open starts from the start value. The first open already has it.
  const opened = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    if (opened.current && latest.current.field) {
      setValue(getInitialFieldValue(latest.current.field));
      setError(null);
      setPending(false);
      running.current = false;
      asked.current = null;
      chipsRef.current?.reset();
    }
    opened.current = true;
  }, [open]);

  const change = useCallback((next: MessageDialogFieldState) => {
    setValue(next);
    edited.current = next !== asked.current?.answer;
    if (edited.current) setError(null);
  }, []);

  const fail = useCallback((text: string) => {
    setError(text);
    const form = formRef.current;
    // The answer of `validate` can come when the user is somewhere else.
    if (form)
      moveFocusInFrame(form, () => {
        focusField(form, chipsRef.current);
      });
  }, []);

  const submit = useCallback(() => {
    const current = latest.current;
    if (!current.field || running.current || current.answered()) return;
    const answer = chipsRef.current ? chipsRef.current.complete() : value;
    const press = (asked.current = { answer });
    edited.current = false;
    const verdict = validateField(current.field, answer, current.requiredText);
    if (typeof verdict === 'string') {
      fail(verdict);
      return;
    }
    if (verdict === null) {
      current.give(answer);
      return;
    }
    running.current = true;
    setPending(true);
    // The rejection is not caught: it reaches the page as an unhandled rejection, with the dialog still open.
    void verdict.then(
      (text) => {
        if (!alive.current || press !== asked.current) return;
        running.current = false;
        setPending(false);
        // A text in the text box is part of the value, so only the chips know whether it differs.
        if ((chipsRef.current?.isEdited() ?? edited.current) || latest.current.answered()) return;
        if (text) fail(text);
        else latest.current.give(answer);
      },
      (reason: unknown) => {
        if (alive.current && press === asked.current) {
          running.current = false;
          setPending(false);
        }
        throw reason;
      },
    );
  }, [value, fail]);

  return { value, error, pending, formRef, chipsRef, change, submit };
}
