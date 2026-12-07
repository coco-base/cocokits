'use client';

import { Fragment, isValidElement, type ReactElement, type Ref } from 'react';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { SegmentElement } from '../internal/segmented-field';
import { useMergedRef } from '../internal/use-merged-ref';
import { useTimePickerContext } from './time-picker-context';
import type { TimePickerFieldProps, TimePickerPart, TimePickerRenderProps } from './time-picker.types';

/** The attributes the part owns; a consumer value can never replace them. */
const RESERVED = ['class'];

function TimePickerFieldImpl({ children, render, ref, ...rest }: TimePickerFieldProps): ReactElement {
  const { handle, parts, theme } = useTimePickerContext('TimePicker.Field');
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const merged = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps(
    {
      ...theme.field,
      className: parts.field.class,
      ref: merged,
      children:
        children ??
        handle.segments.map((segment) => (
          <Fragment key={segment.id}>
            <SegmentElement handle={handle} segment={segment} themeAttrs={theme.segment} />
          </Fragment>
        )),
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as TimePickerRenderProps;
  return renderElement<TimePickerRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The part that holds the segments of the time. It renders a `<span>` with one segment for each unit: the hour, the
 * minute, optionally the second, and a day period for a 12-hour clock. Each editable segment is a `spinbutton`.
 *
 * Without children it draws the segments itself; the author cannot replace one segment. Children replace all of them.
 *
 * @example
 * <TimePicker.Field />
 * @cckPart field
 * @param props - The Field props.
 * @returns The rendered field.
 */
export const TimePickerField: TimePickerPart<TimePickerFieldProps> = Object.assign(TimePickerFieldImpl, {
  displayName: 'TimePicker.Field',
});
