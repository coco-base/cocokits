import type { DateRange } from '@cocokits/cdk/date';
import type {
  FormFieldControlContext,
  FormFieldControlProps,
  FormFieldControlState,
  FormFieldRootProps,
  FormHiddenInputProps,
} from '../form-field';
import type { CalendarDay, CalendarDayConfig, CalendarView } from '../calendar';
import type { DateFieldLabels } from '../date-field';
import type { PopoverAlign, PopoverSide } from '../popover';

/** The value of a Date picker (`Date | null`) or of a Date range picker (`DateRange | null`). */
export type DatePickerValue = Date | DateRange | null;

/**
 * Which date of the picker. A Date picker has one field, `start`; a range picker has `start` and `end`.
 *
 * @cckValue start - The first (or only) date.
 * @cckValue end - The last date of a range.
 */
export type DatePickerPosition = 'start' | 'end';

/** What each field of a range picker reported last: a date, or `null` while the field is empty. */
export interface RangeDraft {
  /** The start field. */
  readonly start: Date | null;
  /** The end field. */
  readonly end: Date | null;
}

/** The built-in texts of the picker. The segment texts come from the Date field, the calendar texts from the Calendar. */
export interface DatePickerLabels {
  /** Name of the trigger. @defaultValue 'Open calendar' */
  readonly openCalendar: string;
  /** Name of the popup. @defaultValue 'Calendar' */
  readonly calendar: string;
  /** Name of the start field of a range picker. @defaultValue 'Start date' */
  readonly startDate: string;
  /** Name of the end field of a range picker. @defaultValue 'End date' */
  readonly endDate: string;
}

/** The config of the Date picker and the Date range picker, merged from the three levels. */
export interface DatePickerConfig {
  /** A picked day closes the popup. With `false`, the popup stays open after a pick. @defaultValue true */
  readonly closeOnSelect?: boolean | undefined;
  /** The texts of the picker, merged one text at a time. When not set, the English texts apply. */
  readonly labels?: { readonly [Key in keyof DatePickerLabels]?: DatePickerLabels[Key] | undefined } | undefined;
}

/**
 * What the caller gives the picker machine: the author's props and the facts the adapter tracks. A missing fact
 * is `false`.
 */
export interface DatePickerContext extends Omit<FormFieldControlProps, 'filled'> {
  /** `true` for the Date range picker. */
  readonly range: boolean;
  /** The BCP 47 tag. */
  readonly locale: string;
  /** The value: a `Date`, a range or `null`. */
  readonly value: DatePickerValue;
  /** What each field of a range picker holds; leave it out to use the sides of the value. */
  readonly draft?: RangeDraft | undefined;
  /** The name of the hidden input of a range picker's start date. */
  readonly startName?: string | undefined;
  /** The name of the hidden input of a range picker's end date. */
  readonly endName?: string | undefined;
  /** The texts of the picker; a missing one comes from {@link DATE_PICKER_LABELS}. */
  readonly labels?: { readonly [Key in keyof DatePickerLabels]?: DatePickerLabels[Key] | undefined } | undefined;
  /** The segment texts (the `dateField` config). */
  readonly fieldLabels?: Partial<DateFieldLabels> | undefined;
  /** The first day that is valid: a `Date` or an ISO text. */
  readonly min?: Date | string | null | undefined;
  /** The last day that is valid: a `Date` or an ISO text. */
  readonly max?: Date | string | null | undefined;
  /**
   * The finest view. `'month'` shows only year and month, `'year'` only the year; the value is then the first day of
   * the typed or picked period, clamped to `min` and `max`. The blocking function and `dayConfig` are not read.
   * @defaultValue 'day'
   */
  readonly minView?: CalendarView | undefined;
  /** Returns `true` for a day that cannot be chosen. */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /** The `unavailable` flag of a day counts as `isDateUnavailable`. */
  readonly dayConfig?: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /** A range may hold unavailable days. @defaultValue false */
  readonly allowNonContiguousRanges?: boolean | undefined;
  /** The popup is open. */
  readonly open?: boolean | undefined;
  /** The side of the popup. @defaultValue 'bottom' */
  readonly side?: PopoverSide | undefined;
  /** The alignment of the popup. @defaultValue 'start' */
  readonly align?: PopoverAlign | undefined;
  /** The id the adapter generated (SSR-stable). The author's `id`, or the control id of a field, wins. */
  readonly generatedId: string;
  /** The author's `aria-label`; an empty string counts as none. */
  readonly ariaLabel?: string | undefined;
  /** The author's `aria-labelledby`. */
  readonly ariaLabelledBy?: string | undefined;
  /** What the enclosing FormField gives the picker; leave it out outside a field. */
  readonly field?: FormFieldControlContext | undefined;
}

/**
 * Why a complete value counts as invalid.
 *
 * @cckValue before-min - A day is before `min`.
 * @cckValue after-max - A day is after `max`.
 * @cckValue unavailable - A day is blocked by `isDateUnavailable` or `dayConfig`.
 * @cckValue reversed - The start of a range is after its end.
 * @cckValue contains-unavailable - A range holds a blocked day while `allowNonContiguousRanges` is off.
 */
export type DatePickerInvalidReason = 'before-min' | 'after-max' | 'unavailable' | 'reversed' | 'contains-unavailable';

/** What `joinRangeDraft` decides. */
export interface RangeJoin {
  /** The next draft. */
  readonly draft: RangeDraft;
  /** A value to report: the range, or `null`. Missing when nothing is reported. */
  readonly emit?: { readonly value: DateRange | null } | undefined;
}

/** The facts of the picker. */
export interface DatePickerFacts {
  /** A field is incomplete, or exactly one side of a range draft is empty. */
  readonly incomplete: boolean;
  /** The value is not `null`. */
  readonly filled: boolean;
  /** Why the value is invalid; empty while it is valid. */
  readonly invalidReasons: readonly DatePickerInvalidReason[];
  /** The `invalid` fact of the author, or a reason to be invalid. */
  readonly invalid: boolean;
  /** The hidden inputs: one for a Date picker, two for a range picker (start, then end). */
  readonly formInputs: readonly FormHiddenInputProps[];
  /** What the picker reports to its FormField. It is a group: the Label names it. */
  readonly control: FormFieldControlState & { readonly group: true };
}

/** The props of the root: the class, the group role, the ten facts and the open state. */
export interface DatePickerRootProps extends Omit<FormFieldRootProps, 'class'> {
  /** The class of the root part. */
  readonly class: string;
  /** Always `group`. */
  readonly role: 'group';
  /** The id of the picker. */
  readonly id: string;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** The author's `aria-label`. */
  readonly 'aria-label'?: string | undefined;
  /** The author's `aria-labelledby`, or the Label of the field. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The author's ids, then the hints and the errors of the field. */
  readonly 'aria-describedby'?: string | undefined;
  /** `'true'` while disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
}

/** The props of a field. */
export interface DatePickerFieldProps {
  /** The class of the field part. */
  readonly class: string;
  /** The id of the field; the segment ids start with it. */
  readonly id: string;
  /** `start` or `end`; a range picker only. */
  readonly 'data-position'?: DatePickerPosition | undefined;
  /** `group`; a range picker only. */
  readonly role?: 'group' | undefined;
  /** "Start date" or "End date"; a range picker only. */
  readonly 'aria-label'?: string | undefined;
}

/** The props of the separator. */
export interface DatePickerSeparatorProps {
  /** The class of the separator part. */
  readonly class: string;
  /** Always `true`. */
  readonly 'aria-hidden': 'true';
}

/** The props of the trigger that the picker adds to the Popover trigger. */
export interface DatePickerTriggerProps {
  /** The class of the trigger part. The Popover trigger class comes from the Popover. */
  readonly class: string;
  /** Always `button`. */
  readonly type: 'button';
  /** The trigger name. */
  readonly 'aria-label': string;
  /** `haspopup`, `expanded`, `controls`: the Popover trigger's. */
  readonly 'aria-haspopup': 'dialog';
  /** `'true'` while the popup is open. */
  readonly 'aria-expanded': 'true' | 'false';
  /** The id of the content, while it is open. */
  readonly 'aria-controls'?: string | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** The id of the trigger. */
  readonly id: string;
  /** Native `disabled` while the picker is disabled or read-only. */
  readonly disabled?: true | undefined;
}

/** The props of the trigger icon. */
export interface DatePickerTriggerIconProps {
  /** The class of the trigger icon part. */
  readonly class: string;
  /** Always `true`. */
  readonly 'aria-hidden': 'true';
}

/** The props of the popup content that the picker adds to the Popover content. */
export interface DatePickerContentProps {
  /** The class of the content part. The Popover content class comes from the Popover. */
  readonly class: string;
  /** The id of the content. */
  readonly id: string;
  /** Always `dialog`. */
  readonly role: 'dialog';
  /** Always `-1`. */
  readonly tabIndex: -1;
  /** Always `true`: the popup is modal. */
  readonly 'aria-modal': 'true';
  /** The popup name. */
  readonly 'aria-label': string;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** The side of the trigger the popup sits on. */
  readonly 'data-side': PopoverSide;
  /** How the popup lines up with the trigger. */
  readonly 'data-align': PopoverAlign;
}
