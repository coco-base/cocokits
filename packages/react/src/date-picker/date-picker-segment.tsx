'use client';

import type { ReactElement } from 'react';
import { datePickerAnatomy } from '@cocokits/machines/date-picker';
import { useThemeAttrs } from '@cocokits/react-core';
import { SegmentElement } from '../internal/segmented-field';
import { useDatePickerFieldContext } from './date-picker-context';
import type { DatePickerPart, DatePickerSegmentProps } from './date-picker.types';

function DatePickerSegmentImpl({ segment, ...rest }: DatePickerSegmentProps): ReactElement {
  const handle = useDatePickerFieldContext('DatePicker.Segment');
  const themeAttrs = useThemeAttrs(datePickerAnatomy);
  return <SegmentElement handle={handle} segment={segment} themeAttrs={themeAttrs.segment} {...rest} />;
}

/**
 * One segment of a date: a number to type or step, or the fixed text between two numbers. An editable segment has
 * `role="spinbutton"` and a name from its unit and the picker. A fixed text is hidden from a screen reader.
 *
 * Give it one entry of the function in `children` of the `Field`.
 *
 * @cckPart segment
 * @param props - The segment and the span props.
 * @returns The rendered segment.
 */
export const DatePickerSegment: DatePickerPart<DatePickerSegmentProps> = Object.assign(DatePickerSegmentImpl, {
  displayName: 'DatePicker.Segment',
});
