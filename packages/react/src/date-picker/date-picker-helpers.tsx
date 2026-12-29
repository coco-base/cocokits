'use client';

import type { ReactElement } from 'react';
import {
  datePickerAnatomy,
  type DatePickerContext as DatePickerMachineContext,
  type DatePickerPosition,
  type DatePickerValue,
} from '@cocokits/machines/date-picker';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import type { FormParticipationBinding } from '@cocokits/react-core';
import { useCalendarConfig } from '../internal/calendar-config';
import type { CalendarChangeDetails, DateRange } from '../calendar';
import { useDateFieldConfig } from '../internal/date-field-config';
import type { DatePickerCalendarModel } from './date-picker-context';
import { DatePickerContent } from './date-picker-content';
import { DatePickerField } from './date-picker-field';
import { DatePickerSeparator } from './date-picker-separator';
import { DatePickerTrigger } from './date-picker-trigger';
import type { DatePickerTrackedFacts } from './use-date-picker-facts';
import type { DatePickerValueState } from './use-date-picker-value';
import type { DatePickerRootInput } from './date-picker-values';

/** The props of a root that the picker reads itself; every other prop passes to the root element. */
const PICKER_PROPS: ReadonlySet<string> = new Set([
  'value',
  'defaultValue',
  'onValueChange',
  'open',
  'defaultOpen',
  'onOpenChange',
  'closeOnSelect',
  'min',
  'max',
  'isDateUnavailable',
  'dayConfig',
  'defaultFocusedValue',
  'defaultView',
  'minView',
  'numberOfMonths',
  'pagedNavigation',
  'locale',
  'labels',
  'name',
  'startName',
  'endName',
  'allowNonContiguousRanges',
  'id',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'disabled',
  'readOnly',
  'required',
  'invalid',
  'pending',
  'touched',
  'dirty',
  'submitted',
  'hidden',
]);

/**
 * The native props of a root: everything the picker does not read itself.
 *
 * @param props - The props of the root.
 * @returns The props for the root element.
 */
export function ownRest(props: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(props).filter(([name]) => !PICKER_PROPS.has(name)));
}

/**
 * Moves focus to the first or the last editable segment of a field.
 *
 * @param root - The root element.
 * @param range - Whether the picker is a range picker.
 * @param position - The field.
 * @param which - The first or the last editable segment.
 * @param options - The options of the native `focus()`.
 */
export function focusFieldSegment(
  root: HTMLElement | null,
  range: boolean,
  position: DatePickerPosition,
  which: 'first' | 'last',
  options?: FocusOptions,
): void {
  const field = root?.querySelector<HTMLElement>(
    range ? `[data-position="${position}"]` : `.${datePickerAnatomy.classes.field}`,
  );
  const spinbuttons = field?.querySelectorAll<HTMLElement>('[role="spinbutton"]');
  if (spinbuttons === undefined || spinbuttons.length === 0) return;
  spinbuttons[which === 'first' ? 0 : spinbuttons.length - 1].focus(options);
}

/**
 * Makes each field show the value again: the field elements have `reset()` from the segment engine.
 *
 * @param root - The root element.
 */
export function resetFields(root: HTMLElement | null): void {
  root
    ?.querySelectorAll<HTMLElement & { reset?: () => void }>(`.${datePickerAnatomy.classes.field}`)
    .forEach((element) => {
      element.reset?.();
    });
}

/** What {@link useDatePickerMachine} reads. */
interface MachineInput {
  readonly range: boolean;
  readonly props: Omit<DatePickerRootInput, 'children' | 'render' | 'ref' | 'onFocus' | 'onBlur' | 'onClick' | 'form'>;
  readonly locale: string;
  readonly labels: DatePickerMachineContext['labels'];
  readonly generatedId: string;
  readonly state: DatePickerValueState;
  readonly tracked: DatePickerTrackedFacts;
  /** Focus is in a segment. */
  readonly focused: boolean;
  readonly participation: FormParticipationBinding;
  readonly field: FormFieldControlContext | undefined;
}

/**
 * The context the picker machine reads: the author's props, the value and the tracked facts. The segment texts come
 * from the Date field config, the provider-level day config from the Calendar config.
 *
 * @param input - The props and the facts.
 * @returns The machine context, without the open state.
 */
export function useDatePickerMachine(input: MachineInput): DatePickerMachineContext {
  const { range, props, state, ...facts } = input;
  const fieldConfig = useDateFieldConfig();
  const calendarConfig = useCalendarConfig({
    ...(props.dayConfig === undefined ? {} : { dayConfig: props.dayConfig }),
  });
  return {
    range,
    locale: facts.locale,
    value: state.value,
    draft: range ? state.draft : undefined,
    startName: props.startName,
    endName: props.endName,
    labels: facts.labels,
    fieldLabels: fieldConfig.labels,
    min: props.min,
    max: props.max,
    minView: range ? undefined : props.minView,
    isDateUnavailable: props.isDateUnavailable,
    dayConfig: calendarConfig.dayConfig,
    allowNonContiguousRanges: props.allowNonContiguousRanges,
    generatedId: facts.generatedId,
    id: props.id,
    name: props.name,
    ariaLabel: props['aria-label'],
    ariaLabelledBy: props['aria-labelledby'],
    ariaDescribedBy: props['aria-describedby'],
    disabled: props.disabled === true || facts.participation.fieldsetDisabled,
    readOnly: props.readOnly,
    required: props.required,
    invalid: props.invalid === true || facts.tracked.blocked,
    pending: props.pending,
    touched: props.touched ?? facts.tracked.touched,
    dirty: props.dirty ?? facts.tracked.dirty,
    submitted: (props.submitted ?? facts.participation.submitted) || facts.tracked.blocked,
    focused: facts.focused,
    hidden: props.hidden,
    field: facts.field,
  };
}

/**
 * What the calendar part gives its Calendar: the options of the picker, the value, and where a pick goes.
 *
 * @param input - The props, the value, the locale and the pick handlers.
 * @returns The model.
 */
export function getCalendarModel(input: {
  readonly props: MachineInput['props'];
  readonly value: DatePickerValue;
  readonly locale: string;
  readonly onPick: (value: Date | DateRange, details: CalendarChangeDetails) => void;
  readonly onPickedAgain: (event: Event) => void;
}): DatePickerCalendarModel {
  const { props, value } = input;
  const start = value === null || value instanceof Date ? value : value.start;
  return {
    value,
    min: props.min,
    max: props.max,
    isDateUnavailable: props.isDateUnavailable,
    dayConfig: props.dayConfig,
    defaultFocusedValue: start ?? props.defaultFocusedValue,
    defaultView: props.defaultView,
    minView: props.minView,
    numberOfMonths: props.numberOfMonths,
    pagedNavigation: props.pagedNavigation,
    locale: input.locale,
    allowNonContiguousRanges: props.allowNonContiguousRanges,
    onPick: input.onPick,
    onPickedAgain: input.onPickedAgain,
  };
}

/**
 * What a root draws when it has no children: the field (two, with the separator, in a range picker), the trigger and
 * the popup. Writing these parts out gives the same markup.
 *
 * @internal
 */
export function DatePickerDefaultLayout({ range }: { readonly range: boolean }): ReactElement {
  return (
    <>
      <DatePickerField position="start" />
      {range && (
        <>
          <DatePickerSeparator />
          <DatePickerField position="end" />
        </>
      )}
      <DatePickerTrigger />
      <DatePickerContent />
    </>
  );
}
