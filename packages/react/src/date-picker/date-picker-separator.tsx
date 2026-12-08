'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { datePickerAnatomy, getSeparatorProps } from '@cocokits/machines/date-picker';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { DatePickerRenderProps } from './date-picker-root.types';
import type { DatePickerPart, DatePickerSeparatorProps } from './date-picker.types';

/** The text between the two fields when the author gave none. */
const DEFAULT_SEPARATOR = '\u2013';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function DatePickerSeparatorImpl({ children, render, ref, ...rest }: DatePickerSeparatorProps): ReactElement {
  const themeAttrs = useThemeAttrs(datePickerAnatomy).separator;
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps(
    {
      ...themeAttrs,
      ...toReactProps(getSeparatorProps()),
      ref: mergedRef,
      children: hasContent(children) ? children : DEFAULT_SEPARATOR,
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
 * The text between the two fields of a range picker. It renders a `<span aria-hidden="true">` with an en dash. Give
 * it children to write another text, such as "to".
 *
 * @example
 * <DateRangePicker.Separator>to</DateRangePicker.Separator>
 * @cckPart separator
 * @param props - The Separator props.
 * @returns The rendered separator.
 */
export const DatePickerSeparator: DatePickerPart<DatePickerSeparatorProps> = Object.assign(DatePickerSeparatorImpl, {
  displayName: 'DatePicker.Separator',
});
