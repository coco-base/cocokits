import { booleanAttribute, Directive, input, numberAttribute, output, type InputSignal } from '@angular/core';
import { CckFormControlBase } from '@cocokits/angular/form-control';
import type { CckCalendarDay, CckCalendarDayConfig, CckCalendarView } from '@cocokits/angular/calendar';
import type { PopoverOpenChangeReason } from '@cocokits/angular/popover';
import { coerceDate } from '@cocokits/cdk/date';
import type { DatePickerLabels } from '@cocokits/machines/date-picker';
import type { PopoverAlign, PopoverSide } from '@cocokits/machines/popover';
import type { ReasonChangeEvent } from '@cocokits/shared';

/**
 * Why the value of a picker changed.
 * @cckValue 'user' - The user typed or stepped a segment, or picked a day.
 * @cckValue 'form-reset' - The form that holds the picker was reset.
 */
export type DatePickerChangeReason = 'user' | 'form-reset';

/**
 * Why the popup of a picker opens or closes: a reason of the Popover, or `'select'` when the user picked a day.
 * @cckValue 'trigger' - The user pressed the trigger.
 * @cckValue 'close' - The user pressed a `cckPopoverClose` button in the popup.
 * @cckValue 'escape' - The user pressed Escape.
 * @cckValue 'outside-press' - The user pressed outside the popup.
 * @cckValue 'focus-out' - The focus left the popup.
 * @cckValue 'select' - The user picked a day, or completed a range, and `closeOnSelect` is on.
 */
export type DatePickerOpenChangeReason = PopoverOpenChangeReason | 'select';

/**
 * What `closePredicate` receives: an object with the `reason` why the popup is about to close, and the `event` behind it.
 */
export type DatePickerOpenChangeDetails = ReasonChangeEvent<DatePickerOpenChangeReason>;

/** An optional boolean input: a value that is not set stays `undefined`, so the config levels below can apply. */
function optionalBoolean(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}

/** A limit as a `Date`: a `Date` or an ISO text; anything else is no limit. */
function asBound(value: unknown): Date | undefined {
  return coerceDate(value) ?? undefined;
}

/**
 * The inputs and the open output that the Date picker and the Date range picker share: the open state, the calendar
 * options, the texts, the naming and the placement. `CckDatePickerBase` extends it and adds the value and the logic.
 *
 * Not for direct use or extension outside CocoKits: it is exported only so that both pickers are one entry point.
 * @internal
 */
@Directive({
  host: {
    '[attr.closeonselect]': 'null',
    '[attr.disableclose]': 'null',
    '[attr.closepredicate]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.isdateunavailable]': 'null',
    '[attr.dayconfig]': 'null',
    '[attr.defaultfocusedvalue]': 'null',
    '[attr.defaultview]': 'null',
    '[attr.numberofmonths]': 'null',
    '[attr.pagednavigation]': 'null',
    '[attr.locale]': 'null',
    '[attr.labels]': 'null',
    '[attr.form]': 'null',
    '[attr.side]': 'null',
    '[attr.align]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.opened]': 'null',
    '[attr.value]': 'null',
  },
})
export abstract class CckDatePickerInputs extends CckFormControlBase {
  /**
   * Whether the popup is open. Use `[(opened)]` to read and change it.
   * @remarks It holds the value you pass, not the current state. `[(opened)]` follows the user and a lock, but not `open()` and `close()`. It is an `input()` with its own output, not a `model()`. A model reports only when its own value changes. After `open()`, `close()` or a time in which the picker was disabled or read-only, it would not report what the user does.
   * @remarks A picker that is disabled or read-only never shows its popup. An open popup then closes, `openedChange` emits `false` once, and the popup stays closed after that, also when `opened` still says `true`. The user opens it again, or `opened` changes to `false` and then to `true`.
   * @example
   * <cck-date-picker [(opened)]="isOpen" aria-label="Birthday" />
   * <!-- In the class: readonly isOpen = signal(false); -->
   * @cckSemantic date-picker.open
   * @defaultValue false
   */
  readonly opened = input(false);

  /**
   * Emits `true` or `false` when the user opens or closes the popup. It also emits `false` once when the popup closes because the picker becomes disabled or read-only.
   * @remarks It is its own `output()`, not part of a `model()`. A model reports only when its own value changes. After `open()`, `close()` or a time in which the picker was disabled or read-only, it would not report what the user does.
   * @remarks It does not emit for `open()` and `close()`. It is not emitted when you change `opened` yourself, with one exception. When you set `opened` to `true` while the picker is disabled or read-only, it is answered with one `false`. The answer comes at the latest when that state ends. An `opened` of `true` in the first render of such a picker is not reported.
   * @cckSemantic date-picker.openChange
   * @cckParity Emits a `boolean`; it carries no reason.
   */
  readonly openedChange = output<boolean>();

  /**
   * Emits when the focus enters the picker from outside, once in each visit. It does not emit while the focus moves between the segments, the trigger and the popup.
   * @remarks A popup that your code opens starts the visit when the focus moves into it.
   * @example
   * <cck-date-picker aria-label="Birthday" (focus)="onFocus($event)" />
   * <!-- In the class: onFocus(event: FocusEvent) { console.log(event.type); } -->
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly focusEvent = output<FocusEvent>({ alias: 'focus' });

  /**
   * Emits when the focus leaves the picker, once in each visit and after `touch`. It does not emit while the popup is open, or when the popup closes and gives the focus back.
   * @remarks When the popup closes and the focus is not in the picker, the visit ends then. That happens when a lock closes the popup, or when your code moves the focus elsewhere. The `target` of the event can then be the picker itself, and its `relatedTarget` the element that has the focus, or `null`.
   * @example
   * <cck-date-picker aria-label="Birthday" (blur)="onBlur($event)" />
   * <!-- In the class: onBlur(event: FocusEvent) { console.log(event.type); } -->
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole field.
   */
  readonly blurEvent = output<FocusEvent>({ alias: 'blur' });

  /**
   * Whether picking a day closes the popup. A range closes after the second day. When not set, the nearest `provideCckDatePickerConfig()`, then the app-wide `datePicker` key applies.
   * @remarks With `false`, the popup stays open after a pick.
   * @example
   * <cck-date-picker [closeOnSelect]="false" aria-label="Birthday" />
   * @cckSemantic date-picker.closeOnSelect
   * @defaultValue true
   */
  readonly closeOnSelect = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * Whether Escape and a press outside keep the popup open. A pick, the trigger, `close()` and a change of `opened` still close it. When not set, Escape and a press outside close the popup.
   * @remarks It runs before `closePredicate`. It does not stop the close after a pick: use `closeOnSelect` for that. A popup that Escape cannot close is harder to leave with the keyboard, so use this input with care.
   * @example
   * <cck-date-picker disableClose aria-label="Birthday" />
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   * @defaultValue false
   */
  readonly disableClose = input(false, { transform: booleanAttribute });

  /**
   * A function that decides whether a close that the user starts happens. Return `false` to keep the popup open. When not set, every close happens.
   * @remarks It runs after `disableClose`, for the trigger, Escape, a press outside and a pick (`'select'`). A refused pick keeps the popup open, but its value is written and reported. It does not run for `close()`, for a change of `opened`, or when the picker becomes disabled or read-only.
   * @example
   * <cck-date-picker [closePredicate]="canClose" aria-label="Birthday" />
   * <!-- In the class: canClose = (details: DatePickerOpenChangeDetails) => details.reason !== 'outside-press'; -->
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  readonly closePredicate = input<((details: DatePickerOpenChangeDetails) => boolean) | undefined>(undefined);

  /**
   * The first day that is valid. It takes a `Date` or an ISO 8601 text. When not set, there is no first day.
   * @remarks The calendar disables the days before it. A typed day before it is kept, but the picker is invalid.
   * @example
   * <cck-date-picker min="2026-12-01" aria-label="Appointment" />
   * @cckSemantic date-picker.min
   */
  readonly min = input<Date | undefined, unknown>(undefined, { transform: asBound });

  /**
   * The last day that is valid. It takes a `Date` or an ISO 8601 text. When not set, there is no last day.
   * @remarks The calendar disables the days after it. A typed day after it is kept, but the picker is invalid.
   * @example
   * <cck-date-picker max="2026-12-31" aria-label="Appointment" />
   * @cckSemantic date-picker.max
   */
  readonly max = input<Date | undefined, unknown>(undefined, { transform: asBound });

  /**
   * A function that tells whether a day is blocked. Return `true` for a day that cannot be chosen. When not set, no day is blocked by a function.
   * @remarks A typed day it blocks is kept, and the picker is invalid. The function runs for each drawn day on each render, so it must be pure.
   * @example
   * <cck-date-picker [isDateUnavailable]="isWeekend" aria-label="Visit" />
   * <!-- In the class: isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6; -->
   * @cckSemantic date-picker.blocking
   */
  readonly isDateUnavailable = input<((date: Date) => boolean) | undefined>(undefined);

  /**
   * A function that sets the tone, the unavailable state and a description of a day in the calendar. It wins over the `dayConfig` of the Calendar config as a whole. When not set, the Calendar config decides.
   * @remarks It gets the day and returns its config, or `undefined` for none.
   * @remarks The function runs for each drawn day on each render, so it must be pure.
   * @example
   * <cck-date-picker [dayConfig]="holidays" aria-label="Visit" />
   * <!-- In the class: holidays = (day: CckCalendarDay) => day.iso === '2026-12-25' ? { unavailable: true } : undefined; -->
   * @cckSemantic date-picker.dayConfig
   */
  readonly dayConfig = input<((day: CckCalendarDay) => CckCalendarDayConfig | undefined) | undefined>(undefined);

  /**
   * The day the calendar starts on each time it opens, when the picker has no value (a range: no start). It takes a `Date` or an ISO 8601 text. When not set, the calendar starts on the value, else on today.
   * @remarks `null` is the same as not set.
   * @example
   * <cck-date-picker defaultFocusedValue="1990-06-01" defaultView="year" aria-label="Birthday" />
   * @cckSemantic date-picker.startDate
   */
  readonly defaultFocusedValue = input<Date | null, Date | string | null | undefined>(null, { transform: coerceDate });

  /**
   * The view the calendar starts in each time it opens.
   * @example
   * <cck-date-picker defaultView="year" aria-label="Birthday" />
   * @cckSemantic date-picker.startView
   * @defaultValue 'day'
   */
  readonly defaultView: InputSignal<CckCalendarView> = input<CckCalendarView>('day');

  /**
   * How many months the calendar shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   * @example
   * <cck-date-range-picker [numberOfMonths]="2" aria-label="Trip" />
   * @cckSemantic date-picker.numberOfMonths
   * @defaultValue 1
   */
  readonly numberOfMonths = input(1, { transform: numberAttribute });

  /**
   * Whether the previous and next buttons of the calendar move by `numberOfMonths` instead of one month.
   * @example
   * <cck-date-range-picker [numberOfMonths]="2" pagedNavigation aria-label="Trip" />
   * @cckSemantic date-picker.pagedNavigation
   * @defaultValue false
   */
  readonly pagedNavigation = input(false, { transform: booleanAttribute });

  /**
   * The BCP 47 language tag, such as `'de-DE'`. It sets the order of the segments, the separators, the digits and the calendar. When not set, the app-wide locale gives the tag, then the locale of Angular.
   * @example
   * <cck-date-picker locale="de-DE" aria-label="Datum" />
   * @cckSemantic *.locale
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * The texts of the picker: the names of the trigger, the popup and, in a range picker, the two fields. Each key replaces one text. When not set, the nearest `provideCckDatePickerConfig()`, then the app-wide `datePicker` key, then the English texts apply.
   * @example
   * <cck-date-picker [labels]="{ openCalendar: 'Kalender öffnen' }" aria-label="Datum" />
   * @cckSemantic date-picker.labels
   */
  readonly labels = input<Partial<DatePickerLabels> | undefined>(undefined);

  /**
   * The `name` of the hidden form input. `FormData` then has the date as `YYYY-MM-DD`. When not set, no hidden input is made.
   * @remarks Signal Forms writes its field name into this input. When not set, the name is the path of the bound forms control.
   * @cckSemantic *.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The `id` of the picker. Inside a form field, an `id` you write wins, and the label follows it. When not set, the picker gets `<fieldId>-control` inside a form field, or a generated id outside one.
   * @cckSemantic *.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The `id` of the form that owns the hidden inputs. Use it when the picker is outside its form. When not set, the form around the picker owns them.
   * @cckSemantic *.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The accessible name of the picker, as `aria-label`. Each segment is named by its unit and then by this text. When not set, name the picker with the label of a form field or with `aria-labelledby`.
   * @cckSemantic *.ariaLabel
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the picker, as `aria-labelledby`. When not set, no element names the picker through this input.
   * @cckSemantic *.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The side of the picker where the popup prefers to open. The popup opens on the other side when there is no room, or below or above when `left` and `right` have none. When not set, the value of the nearest Popover config, then of the app-wide `popover` config, then `'bottom'`.
   * @example
   * <cck-date-picker side="top" aria-label="Birthday" />
   * @cckSemantic date-picker.content.side
   * @defaultValue 'bottom'
   */
  readonly side = input<PopoverSide | undefined>(undefined);

  /**
   * How the popup lines up with the edge of the picker. It moves the popup, not its text.
   * @example
   * <cck-date-picker align="end" aria-label="Birthday" />
   * @cckSemantic date-picker.content.align
   * @defaultValue 'start'
   */
  readonly align = input<PopoverAlign>('start');

  /** The finest view of the calendar and the fields. Only the Date picker sets it; the range picker keeps the days. @internal */
  protected minViewValue(): CckCalendarView {
    return 'day';
  }
}
