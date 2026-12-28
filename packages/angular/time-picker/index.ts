import { CckTimePicker } from './time-picker';
import { CckTimePickerTriggerIcon } from './time-picker-trigger-icon';

export { CckTimePicker } from './time-picker';
export type {
  TimePickerChangeDetails,
  TimePickerChangeReason,
  TimePickerOpenChangeDetails,
  TimePickerOpenChangeReason,
  TimePickerOptionSelectedDetails,
} from './time-picker';
export type {
  TimePickerInterval,
  TimePickerLabels,
  TimePickerOption,
  TimePickerOptionConfig,
} from '@cocokits/machines/time-picker';
export { CckTimePickerTriggerIcon } from './time-picker-trigger-icon';
export { CCK_TIME_PICKER_CONFIG, provideCckTimePickerConfig } from './time-picker-config';
export type { CckTimePickerConfig } from './time-picker-config';

/**
 * Everything you need to write a Time picker in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckTimePickerImports]
 */
export const CckTimePickerImports = [CckTimePicker, CckTimePickerTriggerIcon] as const;
