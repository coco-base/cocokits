'use client';

import type { ReactElement } from 'react';
import { DatePickerRootShell } from './date-picker-root';
import type { DatePickerRootInput } from './date-picker-values';
import type { DatePickerRootProps, DateRangePickerRootProps } from './date-picker-root.types';
import type { DatePickerPart } from './date-picker.types';

function DatePickerRootImpl(props: DatePickerRootProps): ReactElement {
  return <DatePickerRootShell range={false} input={props as unknown as DatePickerRootInput} />;
}

function DateRangePickerRootImpl(props: DateRangePickerRootProps): ReactElement {
  return <DatePickerRootShell range input={props as unknown as DatePickerRootInput} />;
}

/**
 * A form control for one date. The user types into the segments of a date, or opens a calendar in a popup with a
 * button and picks a day there. It renders a `<div role="group">` with the field, the trigger and, while open, the
 * popup, and hidden inputs for forms.
 *
 * With no children, the root draws the default layout. Write the parts out to change it: `Field`, `Segment`,
 * `Trigger`, `TriggerIcon`, `Content` and `Calendar`.
 *
 * The value is a `Date` or `null`. A half-filled picker keeps the last value, or holds `null` when it had none;
 * clearing every segment gives `null`. Picking a day changes only the date part, so a `Date` that has a time keeps
 * it. Control it with `value` and `onValueChange`, or set `defaultValue`. A `min`, a `max` or an unavailable day
 * never stops the user typing: the date is kept, and the picker is invalid.
 *
 * Alt and Arrow Down in a segment open the popup. The popup is modal; Escape closes it and focus returns to the
 * trigger.
 *
 * Inside a `FormField`, the `Label` names the picker. Outside one, give it `aria-label` or `aria-labelledby`.
 *
 * @example
 * <DatePicker.Root aria-label="Birthday" defaultValue="2026-12-05" />
 * @example
 * <DatePicker.Root aria-label="Birthday">
 *   <DatePicker.Field>{(segment) => <DatePicker.Segment segment={segment} />}</DatePicker.Field>
 *   <DatePicker.Trigger>
 *     <DatePicker.TriggerIcon />
 *   </DatePicker.Trigger>
 *   <DatePicker.Content>
 *     <DatePicker.Calendar />
 *   </DatePicker.Content>
 * </DatePicker.Root>
 * @cckPart root
 * @param props - The DatePicker.Root props.
 * @returns The rendered picker.
 */
export const DatePickerRoot: DatePickerPart<DatePickerRootProps> = Object.assign(DatePickerRootImpl, {
  displayName: 'DatePicker.Root',
});

/**
 * A form control for a start and an end date. It works as the `DatePicker.Root`, with two fields and a separator.
 *
 * The value is `{ start, end }`, or `null`. It is reported when both fields are complete, and `null` once both are
 * empty. A start after the end is kept, and the picker is invalid.
 *
 * The popup holds a range calendar: the first pick sets the start and the second sets the end. Escape drops the
 * first pick before it closes the popup. A form gets two inputs, named by `startName` and `endName`.
 *
 * @example
 * <DateRangePicker.Root aria-label="Trip dates" defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />
 * @example
 * <DateRangePicker.Root aria-label="Trip dates">
 *   <DatePicker.Field position="start" />
 *   <DatePicker.Separator>to</DatePicker.Separator>
 *   <DatePicker.Field position="end" />
 *   <DatePicker.Trigger />
 *   <DatePicker.Content />
 * </DateRangePicker.Root>
 * @cckPart root
 * @param props - The DateRangePicker.Root props.
 * @returns The rendered picker.
 */
export const DateRangePickerRoot: DatePickerPart<DateRangePickerRootProps> = Object.assign(DateRangePickerRootImpl, {
  displayName: 'DateRangePicker.Root',
});
