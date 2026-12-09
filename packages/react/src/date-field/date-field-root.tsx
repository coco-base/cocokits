'use client';

import { Fragment, isValidElement, type ReactElement, type Ref } from 'react';
import { DATE_FIELD_DEFAULT_LABELS, DATE_FIELD_UNITS, dateFieldAnatomy } from '@cocokits/machines/date-field';
import { useLocale, useThemeAttrs } from '@cocokits/react-core';
import { useDateFieldConfig } from '../internal/date-field-config';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { SEGMENTED_FIELD_RESERVED, useSegmentedField } from '../internal/segmented-field';
import type { SegmentedFieldRenderProps } from '../internal/segmented-field.types';
import { useMergedRef } from '../internal/use-merged-ref';
import { DateFieldContext } from './date-field-context';
import { DateFieldSegment } from './date-field-segment';
import type { DateFieldRootProps } from './date-field.types';

function DateFieldRootImpl({
  children,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  locale,
  labels,
  name,
  form,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  disabled,
  readOnly,
  required,
  invalid,
  pending,
  touched,
  dirty,
  submitted,
  hidden,
  onFocus,
  onBlur,
  render,
  ref,
  ...rest
}: DateFieldRootProps): ReactElement {
  const themeAttrs = useThemeAttrs(dateFieldAnatomy);
  const config = useDateFieldConfig(labels === undefined ? undefined : { labels });
  const handle = useSegmentedField({
    componentName: 'DateField',
    anatomy: dateFieldAnatomy,
    units: DATE_FIELD_UNITS,
    locale: useLocale(locale),
    labels: { ...DATE_FIELD_DEFAULT_LABELS, ...config.labels },
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    name,
    form,
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    disabled,
    readOnly,
    required,
    invalid,
    pending,
    touched,
    dirty,
    submitted,
    hidden,
    onFocus,
    onBlur,
  });
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, handle.attachRoot);

  const root = mergeProps(
    {
      ...themeAttrs.root,
      ...handle.rootProps,
      ref: mergedRef,
      children: (
        <DateFieldContext value={handle}>
          {handle.segments.map((segment) => (
            <Fragment key={segment.id}>
              {children ? children(segment) : <DateFieldSegment segment={segment} />}
            </Fragment>
          ))}
          {handle.hiddenInput}
        </DateFieldContext>
      ),
    },
    withoutReserved(rest, SEGMENTED_FIELD_RESERVED),
  ) as unknown as SegmentedFieldRenderProps;
  return renderContainerRoot<SegmentedFieldRenderProps, undefined>(render, root, undefined);
}

/** The {@link DateFieldRoot} component and its `displayName`. */
interface DateFieldRootComponent {
  (props: DateFieldRootProps): ReactElement;
  displayName: string;
}

/**
 * A field for typing a date one unit at a time: year, month and day. It renders a `<div role="group">` that holds one
 * `<span>` for each segment and a hidden input for forms. The order, the separators and the digits follow the
 * locale, and so does the calendar: a `fa-IR` field shows the Persian year, month and day.
 *
 * Each editable segment is a `spinbutton`. Type digits, or step with the arrow keys. Page Up and Page Down take a
 * larger step, Home and End go to the lowest and the highest number. Left and Right move between the segments.
 *
 * The value is a `Date`, or `null` while a segment is empty. The field changes only the date part of its value, so a
 * `Date` that has a time keeps it. A `null` value starts at 00:00. Control it with `value` and `onValueChange`, or
 * set `defaultValue` and let the field keep it. A `min` or `max` never stops the user: a date outside them is kept,
 * and the field is invalid.
 *
 * It takes part in native forms. With `name`, `FormData` has the date as `YYYY-MM-DD`, or an empty text. With
 * `required`, the form does not submit while a segment is empty. A form reset restores the start value.
 *
 * Inside a `FormField`, the `Label` names the field and a press on the box focuses the first segment. Outside one,
 * give it `aria-label` or `aria-labelledby`.
 *
 * @example
 * <DateField.Root aria-label="Birthday" defaultValue="2026-12-05" />
 * @example
 * <DateField.Root aria-label="Birthday">{(segment) => <DateField.Segment segment={segment} />}</DateField.Root>
 * @cckPart root
 * @param props - The DateField.Root props.
 * @returns The rendered field.
 */
export const DateFieldRoot: DateFieldRootComponent = Object.assign(DateFieldRootImpl, {
  displayName: 'DateField.Root',
});
