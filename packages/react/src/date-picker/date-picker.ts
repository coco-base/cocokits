import { DatePickerCalendar } from './date-picker-calendar';
import { DatePickerContent } from './date-picker-content';
import { DatePickerField } from './date-picker-field';
import { DatePickerRoot, DateRangePickerRoot } from './date-picker-root-component';
import { DatePickerSegment } from './date-picker-segment';
import { DatePickerSeparator } from './date-picker-separator';
import { DatePickerTrigger } from './date-picker-trigger';
import { DatePickerTriggerIcon } from './date-picker-trigger-icon';
import type { DatePickerRootProps, DateRangePickerRootProps } from './date-picker-root.types';
import type {
  DatePickerCalendarProps,
  DatePickerContentProps,
  DatePickerFieldProps,
  DatePickerPart,
  DatePickerSegmentProps,
  DatePickerSeparatorProps,
  DatePickerTriggerIconProps,
  DatePickerTriggerProps,
} from './date-picker.types';

/** The parts that both roots take. */
interface DatePickerSharedParts {
  readonly Field: DatePickerPart<DatePickerFieldProps>;
  readonly Segment: DatePickerPart<DatePickerSegmentProps>;
  readonly Separator: DatePickerPart<DatePickerSeparatorProps>;
  readonly Trigger: DatePickerPart<DatePickerTriggerProps>;
  readonly TriggerIcon: DatePickerPart<DatePickerTriggerIconProps>;
  readonly Content: DatePickerPart<DatePickerContentProps>;
  readonly Calendar: DatePickerPart<DatePickerCalendarProps>;
}

/** The shape of the {@link DatePicker} namespace. */
interface DatePickerNamespace extends DatePickerSharedParts {
  readonly Root: DatePickerPart<DatePickerRootProps>;
}

/** The shape of the {@link DateRangePicker} namespace. */
interface DateRangePickerNamespace extends DatePickerSharedParts {
  readonly Root: DatePickerPart<DateRangePickerRootProps>;
}

const parts: DatePickerSharedParts = {
  Field: DatePickerField,
  Segment: DatePickerSegment,
  Separator: DatePickerSeparator,
  Trigger: DatePickerTrigger,
  TriggerIcon: DatePickerTriggerIcon,
  Content: DatePickerContent,
  Calendar: DatePickerCalendar,
};

/**
 * The Date picker parts as a namespace: `DatePicker.Root` and its seven parts. A form control for a date, with a
 * calendar in a popup.
 */
export const DatePicker: DatePickerNamespace = { Root: DatePickerRoot, ...parts };

/**
 * The Date range picker as a namespace: `DateRangePicker.Root` and the same seven parts as the Date picker. A form
 * control for a start and an end date, with a range calendar in a popup.
 */
export const DateRangePicker: DateRangePickerNamespace = { Root: DateRangePickerRoot, ...parts };
