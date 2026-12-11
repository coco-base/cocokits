import { TimePickerContent } from './time-picker-content';
import { TimePickerField } from './time-picker-field';
import { TimePickerRoot } from './time-picker-root';
import { TimePickerTrigger } from './time-picker-trigger';
import { TimePickerTriggerIcon } from './time-picker-trigger-icon';
import type {
  TimePickerContentProps,
  TimePickerFieldProps,
  TimePickerPart,
  TimePickerRootProps,
  TimePickerTriggerIconProps,
  TimePickerTriggerProps,
} from './time-picker.types';

/** The shape of the {@link TimePicker} namespace. */
interface TimePickerNamespace {
  readonly Root: TimePickerPart<TimePickerRootProps>;
  readonly Field: TimePickerPart<TimePickerFieldProps>;
  readonly Trigger: TimePickerPart<TimePickerTriggerProps>;
  readonly TriggerIcon: TimePickerPart<TimePickerTriggerIconProps>;
  readonly Content: TimePickerPart<TimePickerContentProps>;
}

/**
 * The Time picker parts as a namespace: `TimePicker.Root`, `.Field`, `.Trigger`, `.TriggerIcon` and `.Content`. A
 * form control for a time of day that the user types or picks from a list.
 */
export const TimePicker: TimePickerNamespace = {
  Root: TimePickerRoot,
  Field: TimePickerField,
  Trigger: TimePickerTrigger,
  TriggerIcon: TimePickerTriggerIcon,
  Content: TimePickerContent,
};
