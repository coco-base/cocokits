import { dataAttr } from '@cocokits/utils';
import { getFormFieldControlProps, type FormFieldControlContext } from '../form-field';
import {
  canStepNumberField,
  formatNumberFieldValue,
  getNumberFieldInputMode,
  isNumberFieldOutOfRange,
  toNumberFieldFormValue,
} from './number-field-logic';
import { numberFieldAnatomy } from './number-field.anatomy';
import type {
  NumberFieldDirection,
  NumberFieldLabels,
  NumberFieldParts,
  NumberFieldProps,
  NumberFieldStepperProps,
} from './number-field.types';

/** The English texts of the Number field, the lowest level of the config. */
export const numberFieldLabels: NumberFieldLabels = { increment: 'Increase', decrement: 'Decrease' };

/**
 * Computes the props of every Number field part and the state it reports to its field. Pure: no DOM, same result
 * on the server and the client. The ten facts go to the root (the group); the input gets the id, the value
 * attributes, the description, the gated `aria-invalid`, native `disabled` and `readonly` and `aria-required`;
 * `name` and the native `required` go to the hidden input only (`formInput`), so the visible input has no `name`.
 * The field counts as invalid when `invalid` is set or the value is outside `[min, max]`.
 *
 * @param state - The author's props and the tracked facts.
 * @param field - What the enclosing FormField gives the control; leave it out outside a field.
 * @returns The part props, the hidden input props and the control state for the field.
 */
export function getNumberFieldProps(state: NumberFieldProps, field?: FormFieldControlContext): NumberFieldParts {
  const { value } = state;
  const { root: control, control: reported } = getFormFieldControlProps(
    { ...state, invalid: state.invalid === true || isNumberFieldOutOfRange(value, state), filled: value !== null },
    field,
  );
  const {
    id,
    name,
    disabled,
    readonly,
    required,
    'aria-invalid': ariaInvalid,
    'aria-describedby': described,
    ...facts
  } = control;
  const stepLocked = reported.disabled === true || reported.readOnly === true;
  const labels = { ...numberFieldLabels, ...state.labels };
  const classes = numberFieldAnatomy.classes;
  const stepper = (
    direction: NumberFieldDirection,
    className: string,
    authorDisabled: boolean | undefined,
  ): NumberFieldStepperProps => {
    const blocked = stepLocked || authorDisabled === true || !canStepNumberField(value, direction, state);
    return {
      class: className,
      type: 'button',
      tabindex: -1,
      'aria-label': labels[direction],
      disabled: blocked ? true : undefined,
      'data-disabled': dataAttr(blocked),
    };
  };
  const text = formatNumberFieldValue(value, state);
  const hasValue = value !== null;
  return {
    root: { class: classes.root, role: 'group', ...facts },
    input: {
      class: classes.input,
      type: 'text',
      role: 'spinbutton',
      id,
      value: text,
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      inputmode: state.inputMode ?? getNumberFieldInputMode(state),
      form: state.form === '' ? undefined : state.form,
      disabled,
      readonly,
      'aria-valuenow': hasValue ? value : undefined,
      'aria-valuemin': state.min,
      'aria-valuemax': state.max,
      'aria-valuetext': hasValue ? text : undefined,
      'aria-required': required ? 'true' : undefined,
      'aria-invalid': ariaInvalid,
      'aria-describedby': described,
    },
    increment: stepper('increment', classes.increment, state.incrementDisabled),
    decrement: stepper('decrement', classes.decrement, state.decrementDisabled),
    formInput: { name, disabled, required, values: [toNumberFieldFormValue(value)] },
    stepLocked,
    control: reported,
  };
}
