import { NumberField as BaseNumberField } from '@cocokits/react/number-field';
import { NumberFieldRoot, type NumberFieldRootComponent } from './number-field-root';

/** The cocokits {@link NumberField} parts: the themed `Root` and the base `Input`, `Increment` and `Decrement`. */
interface NumberFieldNamespace {
  readonly Root: NumberFieldRootComponent;
  readonly Input: typeof BaseNumberField.Input;
  readonly Increment: typeof BaseNumberField.Increment;
  readonly Decrement: typeof BaseNumberField.Decrement;
}

/**
 * The cocokits Number field as a namespace: the themed `NumberField.Root` and the base `NumberField.Input`,
 * `NumberField.Increment` and `NumberField.Decrement`.
 */
export const NumberField: NumberFieldNamespace = {
  Root: NumberFieldRoot,
  Input: BaseNumberField.Input,
  Increment: BaseNumberField.Increment,
  Decrement: BaseNumberField.Decrement,
};
