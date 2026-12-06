'use client';

import type { ReactElement } from 'react';
import { timeFieldAnatomy } from '@cocokits/machines/time-field';
import { useThemeAttrs } from '@cocokits/react-core';
import { SegmentElement } from '../internal/segmented-field';
import { useTimeFieldContext } from './time-field-context';
import type { TimeFieldSegmentProps } from './time-field.types';

function TimeFieldSegmentImpl({ segment, ...rest }: TimeFieldSegmentProps): ReactElement {
  const handle = useTimeFieldContext('TimeField.Segment');
  const themeAttrs = useThemeAttrs(timeFieldAnatomy);
  return <SegmentElement handle={handle} segment={segment} themeAttrs={themeAttrs.segment} {...rest} />;
}

/** The {@link TimeFieldSegment} component and its `displayName`. */
interface TimeFieldSegmentComponent {
  (props: TimeFieldSegmentProps): ReactElement;
  displayName: string;
}

/**
 * One segment of the time: an hour, a minute, a second or a day period that the user types into or steps with the
 * arrow keys, or the fixed text between two of them. Renders a `<span>`; an editable segment has `role="spinbutton"` and is named by
 * its unit and the name of the field. A fixed text is hidden from a screen reader.
 *
 * Give it one entry of the function in `children` of the root. Without that function the root renders every
 * segment itself.
 *
 * @cckPart segment
 * @param props - The segment and the span props.
 * @returns The rendered segment.
 */
export const TimeFieldSegment: TimeFieldSegmentComponent = Object.assign(TimeFieldSegmentImpl, {
  displayName: 'TimeField.Segment',
});
