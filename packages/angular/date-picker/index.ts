import { CckDatePicker } from './date-picker';
import { CckDatePickerTriggerIcon } from './date-picker-trigger-icon';
import { CckDateRangePicker } from './date-range-picker';

export { CckDatePicker } from './date-picker';
export { CckDateRangePicker } from './date-range-picker';
export { CckDatePickerBase } from './date-picker-base';
export type { DatePickerChangeReason } from './date-picker-base';
export type { DatePickerOpenChangeDetails, DatePickerOpenChangeReason } from './date-picker-inputs';
export { CckDatePickerTriggerIcon } from './date-picker-trigger-icon';
export { CCK_DATE_PICKER_CONFIG, provideCckDatePickerConfig } from './date-picker-config';
export type { CckDatePickerConfig } from './date-picker-config';
export type { DatePickerLabels } from '@cocokits/machines/date-picker';
export type { CckCalendarDay, CckCalendarDayConfig, CckCalendarView, DateRange } from '@cocokits/angular/calendar';

/**
 * Everything you need to write a Date picker or a Date range picker in a template, with its replacement point. Add it
 * to the `imports` of your component. The Calendar's `cckCalendarCellDef` and `cckCalendarHeader` templates work as
 * children of a picker too: add `CckCalendarImports` for them.
 * @example
 * imports: [CckDatePickerImports]
 */
export const CckDatePickerImports = [CckDatePicker, CckDateRangePicker, CckDatePickerTriggerIcon] as const;
