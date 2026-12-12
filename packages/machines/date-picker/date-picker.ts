import { coerceDate, toCalendarDate, toLocaleCalendar, withDatePart } from '@cocokits/cdk/date';
import { dataAttr } from '@cocokits/utils';
import type { CalendarView } from '../calendar';
import {
  getDateFieldContext,
  createSegmentedFieldState,
  getSegmentedFieldFacts,
  type EditableUnit,
  type SegmentedFieldContext,
  type SegmentedFieldFacts,
} from '../date-field';
import {
  getFormFieldControlProps,
  groupLabelledBy,
  type FormFieldControlParts,
  type FormFieldRootProps,
} from '../form-field';
import { getPopoverProps, popoverIds } from '../popover';
import { datePickerAnatomy } from './date-picker.anatomy';
import { createRangeDraft } from './date-picker-range';
import { getInvalidReasons } from './date-picker-validity';
import type {
  DatePickerContentProps,
  DatePickerContext,
  DatePickerFacts,
  DatePickerFieldProps,
  DatePickerLabels,
  DatePickerPosition,
  DatePickerRootProps,
  DatePickerSeparatorProps,
  DatePickerTriggerIconProps,
  DatePickerTriggerProps,
  RangeDraft,
} from './date-picker.types';

/**
 * The built-in English texts of the picker. A given label replaces one key.
 *
 * @example
 * DATE_PICKER_LABELS.openCalendar; // 'Open calendar'
 */
export const DATE_PICKER_LABELS: DatePickerLabels = {
  openCalendar: 'Open calendar',
  calendar: 'Calendar',
  startDate: 'Start date',
  endDate: 'End date',
};

const { classes } = datePickerAnatomy;

const nonEmpty = (text: string | undefined): string | undefined => (text === '' ? undefined : text);

/** The labels with a missing or `undefined` key taken from {@link DATE_PICKER_LABELS}. */
function labelsOf(context: DatePickerContext): DatePickerLabels {
  const own = context.labels;
  return {
    openCalendar: own?.openCalendar ?? DATE_PICKER_LABELS.openCalendar,
    calendar: own?.calendar ?? DATE_PICKER_LABELS.calendar,
    startDate: own?.startDate ?? DATE_PICKER_LABELS.startDate,
    endDate: own?.endDate ?? DATE_PICKER_LABELS.endDate,
  };
}

/** The id of the root: the author's, else the control id of the FormField, else the one the adapter generated. */
function rootIdOf(context: DatePickerContext): string {
  return nonEmpty(context.id) ?? context.field?.ids?.control ?? context.generatedId;
}

const fieldIdOf = (context: DatePickerContext, position: DatePickerPosition): string =>
  `${rootIdOf(context)}-${position}`;

/** The date a field shows: the value of a Date picker, or the draft side of a range picker. */
function sideOf(context: DatePickerContext, position: DatePickerPosition): Date | null {
  if (!context.range) return context.value instanceof Date ? context.value : null;
  return (context.draft ?? createRangeDraft(context.value))[position];
}

/** The facts the picker gives the form-field control function: the invalid state includes the picker's own reasons. */
function controlOf(context: DatePickerContext, invalid: boolean, filled: boolean): FormFieldControlParts {
  return getFormFieldControlProps({ ...context, name: nonEmpty(context.name), invalid, filled }, context.field);
}

/**
 * The context of one field: the segment engine's context with the picker's anatomy and the units of `minView`
 * (year, month and day; year and month; the year). A Date picker has one field, `start`. The engine instance is controlled by its side of the draft.
 *
 * @param context - The picker.
 * @param position - The field.
 * @returns The context to give `createSegmentedFieldState`, the reducer and the view functions of the Date field.
 */
export function getFieldContext(context: DatePickerContext, position: DatePickerPosition): SegmentedFieldContext {
  const id = fieldIdOf(context, position);
  const labels = labelsOf(context);
  const naming = { ariaLabel: nonEmpty(context.ariaLabel), ariaLabelledBy: nonEmpty(context.ariaLabelledBy) };
  if (context.range) {
    const labelledBy = groupLabelledBy(naming, context.field);
    if (labelledBy === undefined) {
      naming.ariaLabel = [labels[position === 'start' ? 'startDate' : 'endDate'], naming.ariaLabel]
        .filter((text) => text !== undefined)
        .join(', ');
    } else naming.ariaLabelledBy = `${id} ${labelledBy}`;
  }
  const base = getDateFieldContext({
    locale: context.locale,
    labels: context.fieldLabels,
    value: sideOf(context, position),
    min: context.min,
    max: context.max,
    id,
    generatedId: id,
    ariaDescribedBy: context.ariaDescribedBy,
    ...naming,
    disabled: context.disabled,
    readOnly: context.readOnly,
    required: context.required,
    invalid: context.invalid === true || getInvalidReasons(context).length > 0,
    pending: context.pending,
    touched: context.touched,
    dirty: context.dirty,
    submitted: context.submitted,
    focused: context.focused,
    hidden: context.hidden,
    field: context.field,
  });
  return {
    ...base,
    anatomy: { classes: { root: classes.field, segment: classes.segment } },
    units: UNITS_BY_VIEW[context.minView ?? 'day'],
  };
}

/** The hidden input text of a date. */
function textOf(context: DatePickerContext, position: DatePickerPosition, date: Date | null): string {
  const field = { ...getFieldContext(context, position), value: date };
  return getSegmentedFieldFacts(createSegmentedFieldState(field), field).hiddenInputText;
}

/**
 * The facts of the picker, from the facts of its fields: one for a Date picker, the start and the end for a range
 * picker.
 *
 * @param fields - What `getSegmentedFieldFacts` returned for each field, start first.
 * @param draft - What the two fields of a range picker reported last; `null` for a Date picker.
 * @param context - The picker.
 * @returns Incomplete, filled, why it is invalid, the hidden inputs and what the picker reports to its FormField.
 */
export function getDatePickerFacts(
  fields: readonly SegmentedFieldFacts[],
  draft: RangeDraft | null,
  context: DatePickerContext,
): DatePickerFacts {
  const invalidReasons = getInvalidReasons(context);
  const invalid = context.invalid === true || invalidReasons.length > 0;
  const filled = context.value !== null;
  const oneSideEmpty = draft !== null && (draft.start === null) !== (draft.end === null);
  const { root, control } = controlOf(context, invalid, filled);
  const input = (name: string | undefined, text: string) => ({
    name: nonEmpty(name),
    disabled: root.disabled,
    required: root.required,
    values: [text],
  });
  const value = context.value;
  const formInputs = context.range
    ? [
        input(context.startName, value === null || value instanceof Date ? '' : textOf(context, 'start', value.start)),
        input(context.endName, value === null || value instanceof Date ? '' : textOf(context, 'end', value.end)),
      ]
    : [input(root.name, value instanceof Date ? textOf(context, 'start', value) : '')];
  return {
    incomplete: fields.some((field) => field.incomplete) || oneSideEmpty,
    filled,
    invalidReasons,
    invalid,
    formInputs,
    control: { ...control, group: true },
  };
}

/**
 * The props of the root: class, group role, name, the ten facts and the open state. `data-invalid` follows the
 * shown invalid state (`invalid` or a reason to be invalid, after the user touched the picker or tried to submit).
 *
 * @param context - The picker.
 * @param facts - The result of {@link getDatePickerFacts}.
 * @returns The props.
 */
export function getRootProps(context: DatePickerContext, facts: DatePickerFacts): DatePickerRootProps {
  const { root } = controlOf(context, facts.invalid, facts.filled);
  const attrs = Object.fromEntries(
    Object.entries(root).filter(([key]) => key === 'hidden' || key.startsWith('data-')),
  ) as Omit<FormFieldRootProps, 'class'>;
  return {
    class: classes.root,
    role: 'group',
    ...attrs,
    id: rootIdOf(context),
    'data-invalid': dataAttr(root['aria-invalid'] === 'true'),
    'data-state': context.open === true ? 'open' : 'closed',
    'aria-label': nonEmpty(context.ariaLabel),
    'aria-labelledby': groupLabelledBy(
      { ariaLabel: context.ariaLabel, ariaLabelledBy: nonEmpty(context.ariaLabelledBy) },
      context.field,
    ),
    'aria-describedby': root['aria-describedby'],
    'aria-disabled': root.disabled === true ? 'true' : undefined,
  };
}

/**
 * The props of one field. A range picker's field is a named group with its position.
 *
 * @param context - The picker.
 * @param position - The field.
 * @returns The props.
 */
export function getFieldProps(context: DatePickerContext, position: DatePickerPosition): DatePickerFieldProps {
  const id = fieldIdOf(context, position);
  if (!context.range) return { class: classes.field, id };
  const labels = labelsOf(context);
  return {
    class: classes.field,
    id,
    'data-position': position,
    role: 'group',
    'aria-label': position === 'start' ? labels.startDate : labels.endDate,
  };
}

/**
 * The props of the separator of a range picker.
 *
 * @returns The props.
 */
export function getSeparatorProps(): DatePickerSeparatorProps {
  return { class: classes.separator, 'aria-hidden': 'true' };
}

/** The Popover state of the picker: its id, the open state, the side and the alignment; always modal. */
function popoverOf(context: DatePickerContext) {
  return getPopoverProps(
    {
      id: rootIdOf(context),
      open: context.open === true,
      modal: true,
      side: context.side,
      align: context.align ?? 'start',
    },
    () => undefined,
  );
}

/**
 * The props of the trigger that the picker adds to the Popover trigger: its class, its name and the native
 * `disabled`, besides the `aria-*` and `data-state` of the Popover trigger. The picker is disabled or read-only:
 * the trigger is disabled.
 *
 * @param context - The picker.
 * @returns The props.
 */
export function getTriggerProps(context: DatePickerContext): DatePickerTriggerProps {
  const { trigger } = popoverOf(context);
  const { root } = controlOf(context, false, false);
  return {
    class: classes.trigger,
    id: popoverIds(rootIdOf(context)).trigger,
    type: 'button',
    'aria-label': labelsOf(context).openCalendar,
    'aria-haspopup': 'dialog',
    'aria-expanded': trigger['aria-expanded'],
    'aria-controls': trigger['aria-controls'],
    'data-state': trigger['data-state'],
    disabled: root.disabled === true || root.readonly === true ? true : undefined,
  };
}

/**
 * The props of the trigger icon.
 *
 * @returns The props.
 */
export function getTriggerIconProps(): DatePickerTriggerIconProps {
  return { class: classes.triggerIcon, 'aria-hidden': 'true' };
}

/**
 * The props of the popup that the picker adds to the Popover content: its class and its name, besides the role,
 * `aria-modal` and `data-*` of the Popover content. The popup is always modal.
 *
 * @param context - The picker.
 * @returns The props.
 */
export function getContentProps(context: DatePickerContext): DatePickerContentProps {
  const { content } = popoverOf(context);
  return {
    class: classes.content,
    id: content.id,
    role: 'dialog',
    tabIndex: -1,
    'aria-modal': 'true',
    'aria-label': labelsOf(context).calendar,
    'data-state': content['data-state'],
    'data-side': content['data-side'],
    'data-align': content['data-align'],
  };
}

/** The units a field shows for a finest view: the year, the month and the day, down to that view. */
const UNITS_BY_VIEW: Readonly<Record<CalendarView, readonly EditableUnit[]>> = {
  day: ['year', 'month', 'day'],
  month: ['year', 'month'],
  year: ['year'],
};

/**
 * The day a month or year field reports. The field builds a date that keeps the day of the old value; the
 * Calendar gives a picked month or year its first day (the first day in the display calendar, the old time kept,
 * clamped to `min`), so a typed period gives the same value as a picked one. A period that lies wholly
 * outside `min` or `max` cannot be picked; typed, it gives its first day, unclamped, and the picker is invalid.
 *
 * @param context - The picker; its `minView`, `locale`, `min` and `max` decide.
 * @param date - What the field reported: the typed year and month on the day of the old value.
 * @returns `date` itself for the view `'day'`; else the first day of its period with the time of `date`, or `min`
 *   when the period starts before `min` and ends on or after it.
 */
export function getPeriodStart(context: DatePickerContext, date: Date): Date {
  const view = context.minView ?? 'day';
  if (view === 'day') return date;
  const shown = toLocaleCalendar(toCalendarDate(date), context.locale);
  const first = view === 'year' ? shown.set({ month: 1, day: 1 }) : shown.set({ day: 1 });
  const last = first.add(view === 'year' ? { years: 1 } : { months: 1 }).subtract({ days: 1 });
  const minDate = coerceDate(context.min);
  const min = minDate === null ? null : toCalendarDate(minDate);
  // A period that starts after `max` is wholly outside; one that starts inside it needs no clamp to `max`.
  const clamped = min !== null && first.compare(min) < 0 && last.compare(min) >= 0;
  return withDatePart(date, min !== null && clamped ? min : first);
}
