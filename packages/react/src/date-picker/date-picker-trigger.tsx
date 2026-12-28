'use client';

import type { ReactElement } from 'react';
import { datePickerAnatomy, getTriggerProps } from '@cocokits/machines/date-picker';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { PopoverTrigger } from '../popover';
import { withoutEmptyName } from '../internal/merge-props';
import { useDatePickerContext } from './date-picker-context';
import { DatePickerTriggerIcon } from './date-picker-trigger-icon';
import type { DatePickerPart, DatePickerTriggerProps } from './date-picker.types';

function DatePickerTriggerImpl({ children, className, ...rest }: DatePickerTriggerProps): ReactElement {
  const { machine } = useDatePickerContext('DatePicker.Trigger');
  const themeAttrs = useThemeAttrs(datePickerAnatomy).trigger;
  // The Popover trigger adds its own class, `aria-expanded`, `aria-controls` and `data-state`; the picker adds its
  // class, its name and the native `disabled`.
  const { className: ownClass, 'aria-label': ariaLabel, disabled } = toReactProps(getTriggerProps(machine));
  return (
    <PopoverTrigger
      {...themeAttrs}
      className={[ownClass, className].filter(Boolean).join(' ')}
      disabled={disabled}
      aria-label={ariaLabel}
      {...withoutEmptyName(rest)}
    >
      {hasContent(children) ? children : <DatePickerTriggerIcon />}
    </PopoverTrigger>
  );
}

/**
 * The button that opens and closes the popup. It is disabled while the picker is disabled or read-only. Its name is
 * the `openCalendar` text.
 *
 * It is the trigger of the popup, so it also has the class, `aria-haspopup="dialog"`, `aria-expanded` and
 * `data-state` of a `Popover.Trigger`. It draws the `TriggerIcon` when it has no children. Native button props pass through, and `ref` reaches the
 * element.
 *
 * @example
 * <DatePicker.Trigger />
 * @cckPart trigger
 * @param props - The Trigger props.
 * @returns The rendered trigger.
 */
export const DatePickerTrigger: DatePickerPart<DatePickerTriggerProps> = Object.assign(DatePickerTriggerImpl, {
  displayName: 'DatePicker.Trigger',
});
