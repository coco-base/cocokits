'use client';

import { Fragment, isValidElement, type ReactElement, type Ref } from 'react';
import { datePickerAnatomy, getFieldProps } from '@cocokits/machines/date-picker';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { DatePickerFieldContext, useDatePickerContext } from './date-picker-context';
import { DatePickerSegment } from './date-picker-segment';
import type { DatePickerPart, DatePickerFieldProps } from './date-picker.types';
import type { DatePickerRenderProps } from './date-picker-root.types';

/** The attributes the machine owns on the field; a consumer value can never replace them. */
const RESERVED = ['id', 'role', 'data-position', 'aria-label'];

function DatePickerFieldImpl({
  position = 'start',
  children,
  render,
  ref,
  ...rest
}: DatePickerFieldProps): ReactElement {
  const context = useDatePickerContext('DatePicker.Field');
  const themeAttrs = useThemeAttrs(datePickerAnatomy).field;
  const handle = context.fields[position];
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, handle.attachRoot);
  // The focus handlers of the field's engine: leaving one field runs its own leave rule.
  const { onFocus, onBlur } = handle.rootProps;
  const props = mergeProps(
    {
      ...themeAttrs,
      ...toReactProps(getFieldProps(context.machine, position)),
      onFocus,
      onBlur,
      ref: mergedRef,
      children: (
        <DatePickerFieldContext value={handle}>
          {handle.segments.map((segment) => (
            <Fragment key={segment.id}>
              {children ? children(segment) : <DatePickerSegment segment={segment} />}
            </Fragment>
          ))}
        </DatePickerFieldContext>
      ),
    },
    withoutReserved(rest, RESERVED),
  );
  return renderElement<DatePickerRenderProps, undefined>(
    render,
    'span',
    props as unknown as DatePickerRenderProps,
    undefined,
  );
}

/**
 * The segments of one date: year, month and day in the order of the locale. It renders a `<span>` that holds one
 * `<span>` for each segment. A range picker has two, named by `position`.
 *
 * Give it a function in `children` to write the segments yourself: return a `DatePicker.Segment` for each one.
 *
 * @example
 * <DatePicker.Field>{(segment) => <DatePicker.Segment segment={segment} />}</DatePicker.Field>
 * @cckPart field
 * @param props - The Field props.
 * @returns The rendered field.
 */
export const DatePickerField: DatePickerPart<DatePickerFieldProps> = Object.assign(DatePickerFieldImpl, {
  displayName: 'DatePicker.Field',
});
