'use client';

import { useRef, type ReactElement } from 'react';
import { datePickerAnatomy, getContentProps } from '@cocokits/machines/date-picker';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { focusTabStop } from '../internal/calendar-tab-stop';
import { hasContent } from '../internal/has-content';
import { useMergedRef } from '../internal/use-merged-ref';
import { PopoverContent } from '../popover';
import { DatePickerCalendar } from './date-picker-calendar';
import { withoutEmptyName } from '../internal/merge-props';
import { useDatePickerContext } from './date-picker-context';
import type { DatePickerContentProps, DatePickerPart } from './date-picker.types';

function DatePickerContentImpl({
  children,
  className,
  align = 'start',
  ref,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...rest
}: DatePickerContentProps): ReactElement {
  const { machine, onClosed } = useDatePickerContext('DatePicker.Content');
  const themeAttrs = useThemeAttrs(datePickerAnatomy).content;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRef(ref, contentRef, undefined);
  // The popup adds its class and its name to the Popover content, which brings the role, `aria-modal` and `data-*`.
  const { className: ownClass, 'aria-label': ariaLabel } = toReactProps(getContentProps(machine));
  return (
    <PopoverContent
      {...themeAttrs}
      className={[ownClass, className].filter(Boolean).join(' ')}
      align={align}
      aria-label={ariaLabel}
      {...withoutEmptyName(rest)}
      ref={mergedRef}
      onOpenAutoFocus={(event) => {
        onOpenAutoFocus?.(event);
        // The focused day, in place of the first control of the popup. A content with no calendar keeps the first control.
        if (!event.defaultPrevented && focusTabStop(contentRef.current)) event.preventDefault();
      }}
      onCloseAutoFocus={(event) => {
        onCloseAutoFocus?.(event);
        // The Popover returns the focus right after this event.
        queueMicrotask(onClosed);
      }}
    >
      {hasContent(children) ? children : <DatePickerCalendar />}
    </PopoverContent>
  );
}

/**
 * The popup. It is the content of the popup, so it also has the class, `role="dialog"`, `aria-modal="true"` and the
 * `data-*` of a `Popover.Content`, and takes its props. It renders in the overlay container, only while open.
 *
 * It draws the `Calendar` when it has no children. Write the `Calendar` first, then your own content, such as a
 * button that closes with `Popover.Close`.
 *
 * The popup is modal: the page outside is inert and does not scroll, and Tab stays inside. On open, focus goes to the
 * focused day of the calendar, or to the first control of a content with no calendar. To move the focus elsewhere,
 * call `event.preventDefault()` in `onOpenAutoFocus` and focus your own element. On close, it returns to the trigger.
 *
 * @example
 * <DatePicker.Content side="top" />
 * @cckPart content
 * @param props - The Content props.
 * @returns The portal, or nothing while closed.
 */
export const DatePickerContent: DatePickerPart<DatePickerContentProps> = Object.assign(DatePickerContentImpl, {
  displayName: 'DatePicker.Content',
});
