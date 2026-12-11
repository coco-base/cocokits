'use client';

import { isValidElement, type KeyboardEvent, type MouseEvent, type ReactElement, type Ref } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useTimePickerContext } from './time-picker-context';
import { TimePickerTriggerIcon } from './time-picker-trigger-icon';
import type { TimePickerPart, TimePickerRenderProps, TimePickerTriggerProps } from './time-picker.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [
  'id',
  'type',
  'role',
  'disabled',
  'aria-haspopup',
  'aria-expanded',
  'aria-controls',
  'aria-activedescendant',
  'aria-labelledby',
  'aria-label',
  'data-state',
];

function TimePickerTriggerImpl({ children, render, ref, ...rest }: TimePickerTriggerProps): ReactElement {
  const { parts, theme, setTrigger } = useTimePickerContext('TimePicker.Trigger');
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const merged = useMergedRef<HTMLElement>(ref, elementRef, setTrigger);
  const props = mergeProps(
    {
      ...theme.trigger,
      ...toReactProps(parts.trigger),
      // The machine reads the key and the modifiers, so its handlers get the native events.
      onClick: (event: MouseEvent) => {
        parts.trigger.onClick(event.nativeEvent);
      },
      onKeyDown: (event: KeyboardEvent) => {
        parts.trigger.onKeyDown(event.nativeEvent);
      },
      onKeyUp: (event: KeyboardEvent) => {
        parts.trigger.onKeyUp(event.nativeEvent);
      },
      ref: merged,
      children: children ?? <TimePickerTriggerIcon />,
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as TimePickerRenderProps;
  return renderElement<TimePickerRenderProps, undefined>(render, 'button', props, undefined);
}

/**
 * The button that opens the list. It renders a `<button type="button">` with the role `combobox`. DOM focus stays on it
 * while the list is open.
 *
 * @remarks
 * It sets `aria-expanded`, `aria-haspopup="listbox"` and, while the list is in the document, `aria-controls`. The
 * highlighted option is its `aria-activedescendant`. Its name is the `trigger` text of `labels` and the name of the
 * picker. It is disabled while the picker is disabled or read only. Without children it holds a
 * `TimePicker.TriggerIcon`.
 *
 * @example
 * <TimePicker.Trigger><TimePicker.TriggerIcon /></TimePicker.Trigger>
 * @cckPart trigger
 * @param props - The Trigger props.
 * @returns The rendered button.
 */
export const TimePickerTrigger: TimePickerPart<TimePickerTriggerProps> = Object.assign(TimePickerTriggerImpl, {
  displayName: 'TimePicker.Trigger',
});
