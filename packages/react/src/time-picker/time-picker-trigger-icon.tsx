'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { toReactProps } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTimePickerContext } from './time-picker-context';
import type { TimePickerPart, TimePickerRenderProps, TimePickerTriggerIconProps } from './time-picker.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function TimePickerTriggerIconImpl({ children, render, ref, ...rest }: TimePickerTriggerIconProps): ReactElement {
  const { parts, theme } = useTimePickerContext('TimePicker.TriggerIcon');
  const iconName = usePartIcon(timePickerAnatomy, 'triggerIcon', children);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const merged = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps(
    {
      ...theme.triggerIcon,
      ...toReactProps(parts.triggerIcon),
      ref: merged,
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as TimePickerRenderProps;
  return renderElement<TimePickerRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The icon in the trigger. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`: your
 * content, else the icon the theme names in `components.time-picker.icons`, else `clock`.
 *
 * @example
 * <TimePicker.TriggerIcon />
 * @cckPart triggerIcon
 * @param props - The TriggerIcon props.
 * @returns The rendered icon.
 */
export const TimePickerTriggerIcon: TimePickerPart<TimePickerTriggerIconProps> = Object.assign(
  TimePickerTriggerIconImpl,
  { displayName: 'TimePicker.TriggerIcon' },
);
