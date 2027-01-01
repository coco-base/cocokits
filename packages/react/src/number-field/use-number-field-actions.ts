'use client';

import { useMemo, useReducer, useRef, type RefObject } from 'react';
import {
  applyNumberFieldKeyAction,
  commitNumberFieldText,
  getNumberFieldKeyAction,
  isNumberFieldEditAllowed,
  stepNumberFieldValue,
  type NumberFieldChangeReason,
  type NumberFieldDirection,
  type NumberFieldEdit,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '@cocokits/machines/number-field';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { NumberFieldChangeDetails } from './number-field.types';

/** What the actions read at the moment they run. */
export interface NumberFieldActionState {
  readonly value: number | null;
  readonly rules: NumberFieldRules & NumberFieldSteps;
  /** The field is disabled or read-only. */
  readonly stepLocked: boolean;
}

/** What {@link useNumberFieldActions} needs from the Root. */
export interface NumberFieldActionOptions {
  readonly state: NumberFieldActionState;
  /** Sets the number and tells `onValueChange`; only called for a number that differs from the current one. */
  readonly setValue: (value: number | null, details: NumberFieldChangeDetails) => void;
  /** The text the user is typing, `null` while the input shows the number. Written by the actions. */
  readonly draft: RefObject<string | null>;
  /** Shows the text in the input and re-renders; `null` ends the typing. */
  readonly setDraft: (text: string | null) => void;
  /** Marks the field dirty. */
  readonly markDirty: () => void;
  /** The input, to focus and to read the selection of. */
  readonly inputRef: RefObject<HTMLInputElement | null>;
}

/** The actions the input and the buttons call. Stable: they read the latest options when they run. */
export interface NumberFieldActions {
  readonly isEditAllowed: (edit: NumberFieldEdit) => boolean;
  readonly commit: (reason: NumberFieldChangeReason, event: Event) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly step: (direction: NumberFieldDirection, event: Event) => boolean;
}

/**
 * The commit and step logic of the Root, on the pure functions of the machine: commit the typed text, step by a key
 * or a button, and filter what the user types. Internal.
 *
 * @param options - The state, the setters and the refs.
 * @returns The stable actions.
 */
export function useNumberFieldActions(options: NumberFieldActionOptions): NumberFieldActions {
  const latest = useRef(options);
  // The number a change just set, until the next render shows what the parent made of it: two steps of a hold can
  // run before React renders in between.
  const pending = useRef<{ readonly value: number | null } | null>(null);
  const [, render] = useReducer((count: number) => count + 1, 0);
  useIsomorphicLayoutEffect(() => {
    latest.current = options;
    pending.current = null;
  });
  return useMemo(() => {
    const currentValue = (): number | null => (pending.current ? pending.current.value : latest.current.state.value);

    const apply = (value: number | null, reason: NumberFieldChangeReason, event: Event): void => {
      const { setValue, markDirty } = latest.current;
      pending.current = { value };
      markDirty();
      setValue(value, { reason, event });
      // A change that the parent undoes may cause no render of its own; this one drops the pending number.
      render();
    };

    const commit = (reason: NumberFieldChangeReason, event: Event): void => {
      const { state, draft, setDraft } = latest.current;
      const text = draft.current;
      if (text === null) return;
      setDraft(null);
      const result = commitNumberFieldText(text, currentValue(), state.rules);
      if (result.changed) apply(result.value, reason, event);
    };

    // The typed text counts as committed first; the step starts from that number.
    const run = (
      compute: (base: number | null) => number | null,
      reason: NumberFieldChangeReason,
      event: Event,
    ): boolean => {
      const { state, draft, setDraft } = latest.current;
      if (state.stepLocked) return false;
      const before = currentValue();
      const text = draft.current;
      const base = text === null ? before : commitNumberFieldText(text, before, state.rules).value;
      const next = compute(base);
      setDraft(null);
      if (next === before) return false;
      apply(next, reason, event);
      return true;
    };

    return {
      isEditAllowed: (edit) => isNumberFieldEditAllowed(edit, latest.current.state.rules),
      commit,
      onKeyDown: (event) => {
        const { state } = latest.current;
        const action = getNumberFieldKeyAction(event, state.rules);
        if (action === null) return;
        if (action.type === 'commit') {
          commit('keyboard', event);
          return;
        }
        if (state.stepLocked) return;
        event.preventDefault();
        run((base) => applyNumberFieldKeyAction(action, base, state.rules), 'keyboard', event);
      },
      step: (direction, event) =>
        run(
          (base) => stepNumberFieldValue(base, direction, 'step', latest.current.state.rules),
          direction === 'increment' ? 'increment-press' : 'decrement-press',
          event,
        ),
    };
  }, []);
}
