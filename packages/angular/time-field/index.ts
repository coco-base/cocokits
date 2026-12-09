import { CckTimeField } from './time-field';

export { CckTimeField } from './time-field';
export type { TimeFieldChangeDetails, TimeFieldChangeReason } from './time-field';
export type { TimeFieldLabels } from '@cocokits/machines/time-field';
export { CCK_TIME_FIELD_CONFIG, injectTimeFieldConfig, provideCckTimeFieldConfig } from './time-field-config';
export type { CckTimeFieldConfig } from './time-field-config';

/**
 * Everything you need to write a Time field in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckTimeFieldImports]
 */
export const CckTimeFieldImports = [CckTimeField] as const;
