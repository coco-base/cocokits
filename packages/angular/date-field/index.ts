import { CckDateField } from './date-field';

export { CckDateField } from './date-field';
export type { DateFieldChangeDetails, DateFieldChangeReason } from './date-field';
export type { DateFieldLabels } from '@cocokits/machines/date-field';
export { CCK_DATE_FIELD_CONFIG, injectDateFieldConfig, provideCckDateFieldConfig } from './date-field-config';
export type { CckDateFieldConfig } from './date-field-config';
export { CckFieldHiddenInput, CckFieldSegment } from './field-segment';
export { CckSegmentedFieldBase } from './segmented-field-base';
export { CCK_SEGMENTED_FIELD } from './segmented-field-host';
export type { SegmentedFieldHiddenProps, SegmentedFieldHost } from './segmented-field-host';

/**
 * Everything you need to write a Date field in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckDateFieldImports]
 */
export const CckDateFieldImports = [CckDateField] as const;
