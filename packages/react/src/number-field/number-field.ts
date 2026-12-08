import { NumberFieldDecrement } from './number-field-decrement';
import { NumberFieldIncrement } from './number-field-increment';
import { NumberFieldInput } from './number-field-input';
import { NumberFieldRoot } from './number-field-root';
import type {
  NumberFieldDecrementProps,
  NumberFieldIncrementProps,
  NumberFieldInputProps,
  NumberFieldPart,
  NumberFieldRootProps,
} from './number-field.types';

/** The shape of the {@link NumberField} namespace. */
interface NumberFieldNamespace {
  readonly Root: NumberFieldPart<NumberFieldRootProps>;
  readonly Input: NumberFieldPart<NumberFieldInputProps>;
  readonly Increment: NumberFieldPart<NumberFieldIncrementProps>;
  readonly Decrement: NumberFieldPart<NumberFieldDecrementProps>;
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
