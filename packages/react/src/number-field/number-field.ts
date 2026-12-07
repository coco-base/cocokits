import { NumberFieldDecrement } from './number-field-decrement';
import { NumberFieldIncrement } from './number-field-increment';
import { NumberFieldInput } from './number-field-input';
import { NumberFieldRoot } from './number-field-root';
import type {
  NumberFieldInputProps,
  NumberFieldPart,
  NumberFieldRootProps,
  NumberFieldStepperProps,
} from './number-field.types';

/** The shape of the {@link NumberField} namespace. */
interface NumberFieldNamespace {
  readonly Root: NumberFieldPart<NumberFieldRootProps>;
  readonly Input: NumberFieldPart<NumberFieldInputProps>;
  readonly Increment: NumberFieldPart<NumberFieldStepperProps>;
  readonly Decrement: NumberFieldPart<NumberFieldStepperProps>;
}

/**
 * The Number field parts as a namespace: `NumberField.Root`, `NumberField.Input`, `NumberField.Increment` and
 * `NumberField.Decrement`. A text input for a number in the format of the locale, with optional buttons that repeat
 * while held. The Root holds the number; the order of the input and the buttons is yours.
 */
export const NumberField: NumberFieldNamespace = {
  Root: NumberFieldRoot,
  Input: NumberFieldInput,
  Increment: NumberFieldIncrement,
  Decrement: NumberFieldDecrement,
};
