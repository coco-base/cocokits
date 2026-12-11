'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { datePickerAnatomy, getTriggerIconProps } from '@cocokits/machines/date-picker';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { DatePickerRenderProps } from './date-picker-root.types';
import type { DatePickerPart, DatePickerTriggerIconProps } from './date-picker.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function DatePickerTriggerIconImpl({ children, render, ref, ...rest }: DatePickerTriggerIconProps): ReactElement {
  const themeAttrs = useThemeAttrs(datePickerAnatomy).triggerIcon;
  const iconName = usePartIcon(datePickerAnatomy, 'triggerIcon', children);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps(
    {
      ...themeAttrs,
      ...toReactProps(getTriggerIconProps()),
      ref: mergedRef,
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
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
 * The icon in the trigger. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`: your
 * content, else the icon the theme names in `components['date-picker'].icons`, else `calendar`.
 *
 * Content you give it replaces the icon. A theme icon must be registered, for example with `IconProvider`.
 *
 * @example
 * <DatePicker.TriggerIcon />
 * @cckPart triggerIcon
 * @param props - The TriggerIcon props.
 * @returns The rendered icon.
 */
export const DatePickerTriggerIcon: DatePickerPart<DatePickerTriggerIconProps> = Object.assign(
  DatePickerTriggerIconImpl,
  { displayName: 'DatePicker.TriggerIcon' },
);
