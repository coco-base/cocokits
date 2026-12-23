import type { Ref } from 'vue';
import {
  applyNumberFieldKeyAction,
  commitNumberFieldText,
  getNumberFieldKeyAction,
  isNumberFieldEditAllowed,
  stepNumberFieldValue,
  type NumberFieldDirection,
  type NumberFieldEdit,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '@cocokits/machines/number-field';

/** What {@link useNumberFieldActions} needs from the root. */
export interface NumberFieldActionOptions {
  /** The committed number. */
  readonly value: () => number | null;
  /** The locale, format, limits and step sizes. */
  readonly rules: () => NumberFieldRules & NumberFieldSteps;
  /** Whether the field is disabled or read-only. */
  readonly stepLocked: () => boolean;
  /** Writes the number; called only for a number that differs from the current one. */
  readonly setValue: (value: number | null) => void;
  /** The text the user is typing; `null` while the input shows the number. */
  readonly draft: Ref<string | null>;
}

/** The actions of the input and the buttons. */
export interface NumberFieldActions {
  readonly isEditAllowed: (edit: NumberFieldEdit) => boolean;
  readonly commit: () => void;
  readonly onKeydown: (event: KeyboardEvent) => void;
  readonly step: (direction: NumberFieldDirection) => boolean;
}

/**
 * The commit and step logic of the root, on the pure functions of the machine: commit the typed text, step by a key
 * or a button, and filter what the user types.
 *
 * @internal
 * @param options - The state and the setters.
 * @returns The actions.
 */
export function useNumberFieldActions(options: NumberFieldActionOptions): NumberFieldActions {
  const { draft } = options;

  const commit = (): void => {
    const text = draft.value;
    if (text === null) return;
    draft.value = null;
    const result = commitNumberFieldText(text, options.value(), options.rules());
    if (result.changed) options.setValue(result.value);
  };

  // The typed text counts as committed first; the step starts from that number.
  const run = (compute: (base: number | null) => number | null): boolean => {
    if (options.stepLocked()) return false;
    const before = options.value();
    const text = draft.value;
    const base = text === null ? before : commitNumberFieldText(text, before, options.rules()).value;
    const next = compute(base);
    draft.value = null;
    if (next === before) return false;
    options.setValue(next);
    return true;
  };

  return {
    isEditAllowed: (edit) => isNumberFieldEditAllowed(edit, options.rules()),
    commit,
    onKeydown: (event) => {
      const action = getNumberFieldKeyAction(event, options.rules());
      if (action === null) return;
      if (action.type === 'commit') {
        commit();
        return;
      }
      if (options.stepLocked()) return;
      event.preventDefault();
      run((base) => applyNumberFieldKeyAction(action, base, options.rules()));
    },
    step: (direction) => run((base) => stepNumberFieldValue(base, direction, 'step', options.rules())),
  };
}
