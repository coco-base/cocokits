import { CckNumberField } from './number-field';
import { CckNumberFieldInput } from './number-field-input';
import { CckNumberFieldDecrement, CckNumberFieldIncrement } from './number-field-steppers';

export { CckNumberField } from './number-field';
export type { NumberFieldChangeDetails, NumberFieldChangeReason } from './number-field';
export { CckNumberFieldInput } from './number-field-input';
export { CckNumberFieldDecrement, CckNumberFieldIncrement } from './number-field-steppers';
export { CCK_NUMBER_FIELD_CONFIG, provideCckNumberFieldConfig } from './number-field-config';
export type { CckNumberFieldConfig, CckNumberFieldLabels } from './number-field-config';
export type { NumberFormatOptions } from '@cocokits/cdk/i18n';
export type { NumberFieldLabels } from '@cocokits/machines/number-field';

/**
 * Everything you need to write a Number field in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckNumberFieldImports]
 */
export const CckNumberFieldImports = [
  CckNumberField,
  CckNumberFieldInput,
  CckNumberFieldIncrement,
  CckNumberFieldDecrement,
] as const;
