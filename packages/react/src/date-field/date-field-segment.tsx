'use client';

import type { ReactElement } from 'react';
import { dateFieldAnatomy } from '@cocokits/machines/date-field';
import { useThemeAttrs } from '@cocokits/react-core';
import { SegmentElement } from '../internal/segmented-field';
import { useDateFieldContext } from './date-field-context';
import type { DateFieldSegmentProps } from './date-field.types';

function DateFieldSegmentImpl({ segment, ...rest }: DateFieldSegmentProps): ReactElement {
  const handle = useDateFieldContext('DateField.Segment');
  const themeAttrs = useThemeAttrs(dateFieldAnatomy);
  return <SegmentElement handle={handle} segment={segment} themeAttrs={themeAttrs.segment} {...rest} />;
}

/** The {@link DateFieldSegment} component and its `displayName`. */
interface DateFieldSegmentComponent {
  (props: DateFieldSegmentProps): ReactElement;
  displayName: string;
}

/**
 * One segment of the date: a number to type or step, or the fixed text between two numbers. It renders a `<span>`.
 *
 * @remarks
 * An editable segment has `role="spinbutton"` and a name from its unit and the field. A fixed text is hidden from
 * a screen reader. Give it one entry of the function in `children` of the root. Without that function the root
 * renders every segment itself.
 *
 * @cckPart segment
 * @param props - The segment and the span props.
 * @returns The rendered segment.
 */
export const DateFieldSegment: DateFieldSegmentComponent = Object.assign(DateFieldSegmentImpl, {
  displayName: 'DateField.Segment',
});
