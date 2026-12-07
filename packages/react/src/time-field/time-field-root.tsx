'use client';

import { Fragment, isValidElement, type ReactElement, type Ref } from 'react';
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldUnits, timeFieldAnatomy } from '@cocokits/machines/time-field';
import { useLocale, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { SEGMENTED_FIELD_RESERVED, useSegmentedField } from '../internal/segmented-field';
import type { SegmentedFieldRenderProps } from '../internal/segmented-field.types';
import { useTimeFieldConfig } from '../internal/time-field-config';
import { useMergedRef } from '../internal/use-merged-ref';
import { TimeFieldContext } from './time-field-context';
import { TimeFieldSegment } from './time-field-segment';
import type { TimeFieldRootProps } from './time-field.types';

function TimeFieldRootImpl({
  children,
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  locale,
  labels,
  granularity,
  hourCycle,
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
}: TimeFieldRootProps): ReactElement {
  const themeAttrs = useThemeAttrs(timeFieldAnatomy);
  const config = useTimeFieldConfig({ labels, hourCycle, granularity });
  const resolvedLocale = useLocale(locale);
  const handle = useSegmentedField({
    componentName: 'TimeField',
    anatomy: timeFieldAnatomy,
    units: getTimeFieldUnits(resolvedLocale, config.granularity, config.hourCycle),
    locale: resolvedLocale,
    hourCycle: config.hourCycle,
    labels: { ...TIME_FIELD_DEFAULT_LABELS, ...config.labels },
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
        <TimeFieldContext value={handle}>
          {handle.segments.map((segment) => (
            <Fragment key={segment.id}>
              {children ? children(segment) : <TimeFieldSegment segment={segment} />}
            </Fragment>
          ))}
          {handle.hiddenInput}
        </TimeFieldContext>
      ),
    },
    withoutReserved(rest, SEGMENTED_FIELD_RESERVED),
  ) as unknown as SegmentedFieldRenderProps;
  return renderContainerRoot<SegmentedFieldRenderProps, undefined>(render, root, undefined);
}

/** The {@link TimeFieldRoot} component and its `displayName`. */
interface TimeFieldRootComponent {
  (props: TimeFieldRootProps): ReactElement;
  displayName: string;
}

/**
 * A field for typing a time one unit at a time: hour, minute, optionally second, and a day period for a 12-hour
 * clock. It renders a `<div role="group">` that holds one `<span>` for each segment and a hidden input for forms. The
 * order, the separators and the digits follow the locale: `en-US` has a day period, `de-DE` has none.
 *
 * Each editable segment is a `spinbutton`. Type digits, or step with the arrow keys. Page Up and Page Down take a
 * larger step, Home and End go to the lowest and the highest number. Left and Right move between the segments. In a
 * 12-hour clock, `a` and `p` set AM and PM.
 *
 * The value is a `Date`, or `null` while a segment is empty. The field changes only the time part of its value, so a
 * `Date` that has a date keeps it. A `null` value starts today. Control it with `value` and `onValueChange`, or set
 * `defaultValue` and let the field keep it. A `min` or `max` never stops the user: a time outside them is kept, and
 * the field is invalid.
 *
 * It takes part in native forms. With `name`, `FormData` has the time as `HH:mm`, or `HH:mm:ss` with
 * `granularity="second"`, or an empty text. With `required`, the form does not submit while a segment is empty. A
 * form reset restores the start value.
 *
 * Inside a `FormField`, the `Label` names the field and a press on the box focuses the first segment. Outside one,
 * give it `aria-label` or `aria-labelledby`.
 *
 * @example
 * <TimeField.Root aria-label="Start" defaultValue="2026-12-05T14:35" />
 * @example
 * <TimeField.Root aria-label="Start">{(segment) => <TimeField.Segment segment={segment} />}</TimeField.Root>
 * @cckPart root
 * @param props - The TimeField.Root props.
 * @returns The rendered field.
 */
export const TimeFieldRoot: TimeFieldRootComponent = Object.assign(TimeFieldRootImpl, {
  displayName: 'TimeField.Root',
});
