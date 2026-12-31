import { isPlatformBrowser } from '@angular/common';
import {
  Directive,
  ElementRef,
  Injector,
  InjectionToken,
  PLATFORM_ID,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  type ModelSignal,
  type Signal,
} from '@angular/core';
import { IdGenerator, injectLocale, themeAttrs } from '@cocokits/angular-core';
import { focusedElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { coerceDate, type DateRange, type DayOfWeek } from '@cocokits/cdk/date';
import {
  calendarAnatomy,
  getCalendarProps,
  getInitialFocusedDate,
  isPickedAgain,
  transitionCalendar,
  type CalendarDay,
  type CalendarDayConfig,
  type CalendarEvent,
  type CalendarParts,
  type CalendarSelection,
  type CalendarState,
  type CalendarView,
  type CalendarWeekdayFormat,
} from '@cocokits/machines/calendar';
import { containsDeep } from '@cocokits/utils';
import { injectCalendarConfig, type CckCalendarConfig } from './calendar-config';
import { CCK_CALENDAR_HOST } from './calendar-host';

/** The built-in config of a calendar. */

/** The calendar that a part belongs to. A root provides itself, and gives it to the templates the author wrote. @internal */
export const CCK_CALENDAR = new InjectionToken<CckCalendarBase<Date | DateRange>>('CCK_CALENDAR');

/** An optional boolean input: a value that is not set stays `undefined`, so the config levels below can apply. */
function optionalBoolean(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}

/** The local midnight of today. */
function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * The inputs, models and state that the Calendar and the Range calendar share. The two roots extend it and draw the
 * same layout from one template file.
 *
 * Not for direct use or extension outside CocoKits: it is exported only so that both roots are one entry point.
 * @internal
 */
@Directive({
  host: {
    '[class]': 'parts().root.class',
    '[attr.role]': 'parts().root.role',
    '[attr.data-view]': 'parts().root["data-view"]',
    '[attr.data-disabled]': 'parts().root["data-disabled"]',
    '[attr.data-readonly]': 'parts().root["data-readonly"]',
    '[attr.data-range]': 'parts().root["data-range"]',
    '[attr.value]': 'null',
    '[attr.focusedvalue]': 'null',
    '[attr.defaultfocusedvalue]': 'null',
    '[attr.view]': 'null',
    '[attr.defaultview]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.isdateunavailable]': 'null',
    '[attr.dayconfig]': 'null',
    '[attr.labels]': 'null',
    '[attr.firstdayofweek]': 'null',
    '[attr.weekdayformat]': 'null',
    '[attr.fixedweeks]': 'null',
    '[attr.locale]': 'null',
    '[attr.numberofmonths]': 'null',
    '[attr.pagednavigation]': 'null',
    '[attr.autofocus]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '(keydown)': 'parts().root.onKeyDown($event)',
  },
})
export abstract class CckCalendarBase<V extends Date | DateRange> {
  /** The value: one day, or a range of two days. Each root types it. @internal */
  abstract readonly value: ModelSignal<V | null>;

  /** The smallest view of the calendar. Only the Calendar can set it; the Range calendar keeps the days. @internal */
  protected minViewValue(): CalendarView {
    return 'day';
  }

  /** Whether the root picks one day or a range. @internal */
  protected abstract readonly selection: CalendarSelection;

  /**
   * The focused date: the day with the one tab stop, and the day the visible month follows. Use `[(focusedValue)]` to read it, for example to load the data of the visible month, or to move the calendar. When not set, the focused date is the value, else `defaultFocusedValue`, else today.
   * @remarks It changes when the user moves the focus or pages the calendar. It never reports a change that you write.
   * @example
   * <cck-calendar [(focusedValue)]="focused" />
   * <!-- In the class: readonly focused = signal<Date | undefined>(undefined); -->
   * @cckSemantic calendar.focusedDate
   */
  readonly focusedValue = model<Date | undefined>(undefined);

  /**
   * The day the calendar starts on when it has no value and `focusedValue` is not set. It takes a `Date` or an ISO 8601 string. When not set, the calendar starts on today.
   * @remarks `null` is the same as not set.
   * @remarks A calendar that is rendered ahead of time must set it (or a value), so the server and the browser show the same month.
   * @example
   * <cck-calendar defaultFocusedValue="2026-12-05" />
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultFocusedValue = input<Date | null, Date | string | null | undefined>(null, { transform: coerceDate });

  /**
   * What the calendar shows: the days of the months (`day`), the months of a year (`month`) or a page of years (`year`). Use `[(view)]` to read it or to change it. When not set, the calendar keeps its own view, which starts as `defaultView`.
   * @remarks The view changes when the user opens the view trigger or picks a year or a month. It never reports a change that you write.
   * @example
   * <cck-calendar [(view)]="view" />
   * <!-- In the class: readonly view = signal<CckCalendarView | undefined>('year'); -->
   * @cckSemantic calendar.view
   */
  readonly view = model<CalendarView | undefined>(undefined);

  /**
   * The view the calendar starts in when `view` is not set.
   * @example
   * <cck-calendar defaultView="year" />
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue 'day'
   */
  readonly defaultView = input<CalendarView>('day');

  /**
   * The first day the user can pick. It takes a `Date` or an ISO 8601 string. When not set, there is no first day.
   * @remarks `null` means there is no first day.
   * @remarks Days before it are disabled, and so are the months and years that end before it.
   * @example
   * <cck-calendar min="2026-12-01" />
   * @cckSemantic calendar.min
   */
  readonly min = input<Date | null, Date | string | null | undefined>(null, { transform: coerceDate });

  /**
   * The last day the user can pick. It takes a `Date` or an ISO 8601 string. When not set, there is no last day.
   * @remarks `null` means there is no last day.
   * @remarks Days after it are disabled, and so are the months and years that start after it.
   * @example
   * <cck-calendar max="2026-12-31" />
   * @cckSemantic calendar.max
   */
  readonly max = input<Date | null, Date | string | null | undefined>(null, { transform: coerceDate });

  /**
   * A function that tells whether a day is blocked. Return `true` for a day that cannot be selected. When not set, no day is blocked by a function.
   * @remarks A blocked day keeps its focus stop and cannot be selected. The function runs for each drawn day on each render, so it must be pure.
   * @example
   * <cck-calendar [isDateUnavailable]="isWeekend" />
   * <!-- In the class: isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6; -->
   * @cckSemantic calendar.blocking
   */
  readonly isDateUnavailable = input<((date: Date) => boolean) | undefined>(undefined);

  /**
   * A function that sets the tone, the unavailable state and a description of a day. It gets the day and returns its config, or `undefined` for none. When not set, the config gives the function.
   * @remarks The function runs for each drawn day on each render, so it must be pure. A `description` is hidden text that the day points at, and a `tone` goes to the theme. This input wins over the config.
   * @example
   * <cck-calendar [dayConfig]="holidays" />
   * <!-- In the class: holidays = (day: CckCalendarDay) => day.iso === '2026-12-25' ? { description: 'Christmas' } : undefined; -->
   * @cckSemantic calendar.dayConfig
   */
  readonly dayConfig = input<((day: CalendarDay) => CalendarDayConfig | undefined) | undefined>(undefined);

  /**
   * The built-in texts, merged over the config and the English defaults one text at a time. A text is a string, or a function that gets the period it names. When not set, the config or the English texts apply.
   * @example
   * <cck-calendar [labels]="{ nextMonth: 'Weiter' }" />
   * @cckSemantic calendar.labels
   */
  readonly labels = input<CckCalendarConfig['labels']>(undefined);

  /**
   * The first day of the week, 0 (Sunday) to 6 (Saturday). When not set, the config or the locale decides.
   * @example
   * <cck-calendar [firstDayOfWeek]="1" />
   * @cckSemantic calendar.firstDayOfWeek
   */
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined);

  /**
   * How long the weekday names above the days are. When not set, the config gives the value.
   * @example
   * <cck-calendar weekdayFormat="short" />
   * @cckSemantic calendar.weekdayFormat
   * @defaultValue 'narrow'
   */
  readonly weekdayFormat = input<CalendarWeekdayFormat | undefined>(undefined);

  /**
   * Whether every month has six weeks. When not set, the config gives the value. With `false`, a month shows only the weeks it needs.
   * @example
   * <cck-calendar fixedWeeks />
   * @cckSemantic calendar.fixedWeeks
   * @defaultValue false
   */
  readonly fixedWeeks = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * The BCP 47 language tag that sets the calendar system, the digits, the names, the first day of the week and the weekend days. When not set, the `locale` of the app config applies, then the `LOCALE_ID` of Angular.
   * @example
   * <cck-calendar locale="fa-IR" />
   * @cckSemantic calendar.locale
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * How many months the day view shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   * @example
   * <cck-calendar [numberOfMonths]="2" />
   * @cckSemantic calendar.numberOfMonths
   * @defaultValue 1
   */
  readonly numberOfMonths = input(1, { transform: numberAttribute });

  /**
   * Whether previous and next move by `numberOfMonths` months instead of one.
   * @example
   * <cck-calendar [numberOfMonths]="2" pagedNavigation />
   * @cckSemantic calendar.pagedNavigation
   * @defaultValue false
   */
  readonly pagedNavigation = input(false, { transform: booleanAttribute });

  /**
   * Whether the focus moves to the day, month or year with the one tab stop after the first render. It works at mount only: a later change does nothing.
   * @remarks A disabled calendar has nothing to focus, and nothing happens on the server. The focused date is not reported.
   * @example
   * <cck-calendar autoFocus aria-label="Appointment date" />
   * @cckSemantic calendar.focusOnMount
   * @defaultValue false
   */
  readonly autoFocus = input(false, { transform: booleanAttribute });

  /**
   * Whether the calendar is disabled. The days and the buttons cannot be focused or used, and the value does not change.
   * @example
   * <cck-calendar disabled />
   * @cckSemantic calendar.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether the calendar is read-only. The user can move around and page, but cannot select a day.
   * @example
   * <cck-calendar readonly />
   * @cckSemantic calendar.readonly
   * @defaultValue false
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(calendarAnatomy);

  /** The injector the calendar gives the header template, so the part directives find their calendar. @internal */
  readonly _templateInjector: Injector = Injector.create({
    providers: [{ provide: CCK_CALENDAR, useValue: this }],
    parent: inject(Injector),
  });

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly id = inject(IdGenerator).getId(calendarAnatomy.classes.root);
  private readonly appLocale = injectLocale();
  private readonly config = injectCalendarConfig(() => ({
    firstDayOfWeek: this.firstDayOfWeek(),
    weekdayFormat: this.weekdayFormat(),
    fixedWeeks: this.fixedWeeks(),
    labels: this.labels(),
    dayConfig: this.dayConfig(),
  }));
  private readonly ownHost = inject(CCK_CALENDAR_HOST, { self: true });
  private readonly outerHost = inject(CCK_CALENDAR_HOST, { skipSelf: true, optional: true });

  /** The adapter reads the clock once, when the calendar is created. */
  private readonly clock = today();
  /** Today, for the machine: set after mount, so a server in another time zone marks no wrong day. */
  private readonly todayAfterMount = signal<Date | undefined>(undefined);
  private readonly visibleStart = signal<Date | undefined>(undefined);
  private readonly anchor = signal<Date | null>(null);
  private readonly preview = signal<Date | null>(null);
  private restoreFocus = false;

  /** The day cell template the author wrote: the calendar's own, else the one of the host above. @internal */
  readonly _cellTemplate = computed(() => this.ownHost.cellTemplate() ?? this.outerHost?.cellTemplate() ?? null);
  /** The header template the author wrote: the calendar's own, else the one of the host above. @internal */
  readonly _headerTemplate = computed(() => this.ownHost.headerTemplate() ?? this.outerHost?.headerTemplate() ?? null);

  /** The parent's `focusedValue`, else the value or `defaultFocusedValue`; all are clamped to `min` and `max`, and nothing is written back. */
  private readonly focusedDate = computed(() => {
    const focused = this.focusedValue();
    return getInitialFocusedDate({
      value: focused === undefined ? this.value() : undefined,
      startAt: focused ?? this.defaultFocusedValue(),
      today: this.clock,
      min: this.min(),
      max: this.max(),
    });
  });

  private readonly shownView = computed(() => this.view() ?? this.defaultView());

  private readonly state = computed<CalendarState>(() => {
    return {
      ...this.config(),
      ...this.rootState(),
      id: this.id,
      selection: this.selection,
      locale: this.locale() ?? this.appLocale(),
      value: this.value(),
      focusedDate: this.focusedDate(),
      visibleStart: this.visibleStart(),
      view: this.shownView(),
      minView: this.minViewValue(),
      min: this.min(),
      max: this.max(),
      isDateUnavailable: this.isDateUnavailable(),
      numberOfMonths: this.numberOfMonths(),
      pagedNavigation: this.pagedNavigation(),
      disabled: this.disabled(),
      readonly: this.readonly(),
      today: this.todayAfterMount(),
      anchor: this.anchor(),
      preview: this.preview(),
    };
  });

  /** The part props from the machine. @internal */
  readonly parts: Signal<CalendarParts> = computed(() => getCalendarProps(this.state(), this.send));

  constructor() {
    afterNextRender(() => {
      this.todayAfterMount.set(this.clock);
      if (this.autoFocus()) this.focusWhenHere();
    });
    // The focus follows the focused date only when a cell had it before the change. The effect runs before the
    // view is updated, while the old cell is still in the document; the render effect moves the focus after it.
    effect(() => {
      this.focusedDate();
      this.shownView();
      this.visibleStart();
      this.value();
      if (this.browser) this.restoreFocus = this.cellHasFocus();
    });
    afterRenderEffect(() => {
      this.focusedDate();
      this.shownView();
      this.visibleStart();
      this.value();
      if (!this.restoreFocus) return;
      this.restoreFocus = false;
      this.focusWhenHere();
    });
  }

  /**
   * Moves the focus to the day, month or year that has the one tab stop. A disabled calendar has none, so nothing happens. It reports nothing.
   * @remarks The `options` go to the native `focus()`. To focus the calendar when it is first shown, use `autoFocus`.
   * @example
   * // calendar = viewChild.required(CckCalendar)
   * this.calendar().focus();
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void {
    this.element.querySelector<HTMLElement>(`.${calendarAnatomy.classes.cellTrigger}[tabindex="0"]`)?.focus(options);
  }

  /** Moves the focus for a change that the user did not make here. It waits while the user is in the page around a frame. */
  private focusWhenHere(): void {
    moveFocusInFrame(this.element, () => {
      this.focus();
    });
  }

  /** The state a root adds to the shared state. @internal */
  protected rootState(): Partial<CalendarState> {
    return {};
  }

  /** Sets the value that the user picked, and reports it with the event of the pick. @internal */
  protected abstract setValue(value: Date | DateRange, event: Event | null): void;

  private cellHasFocus(): boolean {
    const active = focusedElement(this.element.ownerDocument, [this.element]);
    return (
      active !== null &&
      containsDeep(this.element, active) &&
      active.classList.contains(calendarAnatomy.classes.cellTrigger)
    );
  }

  /**
   * Applies what the machine answers to an event: the user's changes are reported, the rest is kept. The reports come in
   * the order focused date, view, value; a focused date that is shown already is no change.
   */
  private readonly send = (event: CalendarEvent): void => {
    const state = this.state();
    const { anchor, preview, visibleStart, focusedDate, view, value } = transitionCalendar(state, event);
    if (anchor !== undefined) this.anchor.set(anchor);
    if (preview !== undefined) this.preview.set(preview);
    if (visibleStart !== undefined) this.visibleStart.set(visibleStart);
    if (focusedDate !== undefined && focusedDate.getTime() !== state.focusedDate.getTime()) {
      this.focusedValue.set(focusedDate);
    }
    if (view !== undefined) this.view.set(view);
    if (value !== undefined) this.setValue(value, 'event' in event ? event.event : null);
    if (event.type === 'CELL.CLICK' && isPickedAgain(state, event)) this.outerHost?.pickedAgain()?.(event.event);
  };
}

/**
 * Finds the calendar a part belongs to.
 *
 * @param part - The part's name, for the error message.
 * @returns The calendar.
 * @internal
 */
export function injectCckCalendar(part: string): CckCalendarBase<Date | DateRange> {
  const calendar = inject(CCK_CALENDAR, { optional: true });
  if (!calendar) throw new Error(`CocoKits: ${part} must be placed inside a <cck-calendar> or a <cck-range-calendar>.`);
  return calendar;
}
