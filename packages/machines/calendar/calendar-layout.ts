import { formatDate, formatDateToParts, isWeekend, type CalendarDate } from '@cocokits/cdk/date';
import {
  CELLS_PER_ROW,
  YEARS_PER_PAGE,
  addDays,
  dayKey,
  displayDay,
  monthStart,
  nativeDay,
  pageStartYear,
  shownView,
  weeksOf,
  yearStart,
} from './calendar-dates';
import { beyondLimits, configOf, isUnavailableDay, rangeLimits, selectionBounds } from './calendar-days';
import { CALENDAR_LABELS } from './calendar-labels';
import type {
  CalendarCellState,
  CalendarGridState,
  CalendarLabels,
  CalendarLayout,
  CalendarState,
  CalendarView,
  CalendarWeekdayState,
} from './calendar.types';

/** The labels of the state over the English defaults, one key at a time. */
export function resolveLabels(state: Pick<CalendarState, 'labels'>): CalendarLabels {
  const labels: Record<string, unknown> = { ...CALENDAR_LABELS };
  for (const [name, text] of Object.entries(state.labels ?? {})) {
    if (text !== undefined) labels[name] = text;
  }
  return labels as unknown as CalendarLabels;
}

/** The number of visible months, at least one. */
export function monthCount(state: Pick<CalendarState, 'numberOfMonths'>): number {
  return Math.max(1, Math.floor(state.numberOfMonths ?? 1));
}

/**
 * The first visible month of the day view, as the local midnight of its first day. It is the stored one while the
 * focused date is inside the visible months; else the months page: before them, the focused month comes first; after
 * them, it comes last.
 */
export function resolveVisibleStart(state: CalendarState): Date {
  const count = monthCount(state);
  const focus = monthStart(displayDay(state.focusedDate, state.locale));
  if (state.visibleStart == null) return nativeDay(focus);
  const stored = monthStart(displayDay(state.visibleStart, state.locale));
  if (focus.compare(stored) < 0) return nativeDay(focus);
  if (focus.compare(stored.add({ months: count - 1 })) > 0) return nativeDay(focus.subtract({ months: count - 1 }));
  return nativeDay(stored);
}

interface Context {
  readonly state: CalendarState;
  readonly minKey: number;
  readonly maxKey: number;
  readonly bounds: ReturnType<typeof selectionBounds>;
}

function outOfBounds(context: Context, first: Date, last: Date): boolean {
  return dayKey(last) < context.minKey || dayKey(first) > context.maxKey;
}

function dayFlags(
  context: Context,
  date: Date,
  outsideMonth: boolean,
): Pick<CalendarCellState, 'selected' | 'rangeStart' | 'rangeEnd'> {
  const { state, bounds } = context;
  const key = dayKey(date);
  const inside = !outsideMonth && bounds !== null && key >= bounds.start && key <= bounds.end;
  const range = state.selection === 'range';
  return {
    selected: inside,
    rangeStart: range && inside && key === bounds.start,
    rangeEnd: range && inside && key === bounds.end,
  };
}

function dayCell(
  context: Context,
  day: CalendarDate,
  month: CalendarDate,
  limits: ReturnType<typeof rangeLimits>,
): CalendarCellState {
  const { state } = context;
  const date = nativeDay(day);
  const outsideMonth = day.month !== month.month || day.year !== month.year;
  const config = configOf(state, date);
  return {
    date,
    view: 'day',
    text: formatDate(day, state.locale, { day: 'numeric' }),
    label: formatDate(day, state.locale, { dateStyle: 'full' }),
    ...dayFlags(context, date, outsideMonth),
    today: state.today != null && dayKey(state.today) === dayKey(date),
    weekend: isWeekend(day, state.locale),
    outsideMonth,
    unavailable: isUnavailableDay(state, date, config),
    disabled: state.disabled === true || outsideMonth || outOfBounds(context, date, date) || beyondLimits(limits, date),
    ...(config?.tone === undefined ? {} : { tone: config.tone }),
    ...(config?.description === undefined || outsideMonth ? {} : { description: config.description }),
  };
}

function periodCell(
  context: Context,
  view: 'month' | 'year',
  first: CalendarDate,
  last: CalendarDate,
  text: string,
  label: string,
): CalendarCellState {
  const { state, bounds } = context;
  const start = nativeDay(first);
  const end = nativeDay(last);
  return {
    date: start,
    view,
    text,
    label,
    selected: bounds !== null && bounds.start <= dayKey(end) && bounds.end >= dayKey(start),
    rangeStart: false,
    rangeEnd: false,
    today: state.today != null && dayKey(state.today) >= dayKey(start) && dayKey(state.today) <= dayKey(end),
    weekend: false,
    outsideMonth: false,
    unavailable: false,
    disabled: state.disabled === true || outOfBounds(context, start, end),
  };
}

function rows<T>(items: readonly T[]): readonly (readonly T[])[] {
  return Array.from({ length: Math.ceil(items.length / CELLS_PER_ROW) }, (_, row) =>
    items.slice(row * CELLS_PER_ROW, (row + 1) * CELLS_PER_ROW),
  );
}

function monthLabel(day: CalendarDate, locale: string): string {
  return formatDate(day, locale, { month: 'long', year: 'numeric' });
}

const WORD_CHARACTER = /[\p{L}\p{M}\p{N}]/u;

/** Whether `text` holds `word` as a whole word: the character after it is not a letter, mark or digit. */
function holdsWord(text: string, word: string): boolean {
  const haystack = text.toLowerCase();
  const needle = word.toLowerCase();
  for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, at + 1)) {
    const next = text.codePointAt(at + needle.length);
    if (next === undefined || !WORD_CHARACTER.test(String.fromCodePoint(next))) return true;
  }
  return false;
}

/**
 * The name of a month cell: it holds the visible text. The long month and year when they already hold the short
 * month as a word ("2026年12月"), else with the `month` part replaced by the short month ("Dec 2026").
 */
function monthCellName(day: CalendarDate, locale: string, shown: string): string {
  const parts = formatDateToParts(day, locale, { month: 'long', year: 'numeric' });
  const long = parts.map((part) => part.value).join('');
  if (holdsWord(long, shown)) return long;
  return parts.map((part) => (part.type === 'month' ? shown : part.value)).join('');
}

function yearText(day: CalendarDate, locale: string): string {
  return formatDate(day, locale, { year: 'numeric' });
}

interface Shown {
  readonly heading: string;
  readonly grids: readonly CalendarGridState[];
  readonly weekdays: readonly CalendarWeekdayState[];
  readonly first: Date;
  readonly last: Date;
}

function dayView(context: Context, labels: CalendarLabels): Shown {
  const { state } = context;
  const count = monthCount(state);
  const start = monthStart(displayDay(resolveVisibleStart(state), state.locale));
  const months = Array.from({ length: count }, (_, index) => start.add({ months: index }));
  const monthWeeks = months.map((month) =>
    weeksOf(month, state.locale, state.firstDayOfWeek, state.fixedWeeks === true),
  );
  const first = nativeDay(monthWeeks[0]?.[0]?.[0] ?? start);
  const lastWeeks = monthWeeks[count - 1] ?? [];
  const last = nativeDay(lastWeeks[lastWeeks.length - 1]?.[6] ?? start);
  const limits = rangeLimits(state, first, last);
  const grids = months.map((month, index): CalendarGridState => {
    return {
      id: `${state.id}-grid-${String(index)}`,
      label: monthLabel(month, state.locale),
      weeks: (monthWeeks[index] ?? []).map((week) => week.map((day) => dayCell(context, day, month, limits))),
    };
  });
  const format = state.weekdayFormat ?? 'narrow';
  const weekdays = (monthWeeks[0]?.[0] ?? []).map((day): CalendarWeekdayState => ({
    text: formatDate(day, state.locale, { weekday: format }),
    label: formatDate(day, state.locale, { weekday: 'long' }),
    weekend: isWeekend(day, state.locale),
  }));
  const heading =
    count === 1
      ? monthLabel(start, state.locale)
      : labels.periodRange(monthLabel(start, state.locale), monthLabel(months[count - 1] ?? start, state.locale));
  const lastMonth = months[count - 1] ?? start;
  return {
    heading,
    grids,
    weekdays,
    first: nativeDay(start),
    last: nativeDay(lastMonth.add({ months: 1 }).subtract({ days: 1 })),
  };
}

function monthView(context: Context): Shown {
  const { state } = context;
  const year = yearStart(displayDay(state.focusedDate, state.locale));
  const total = year.calendar.getMonthsInYear(year);
  const cells = Array.from({ length: total }, (_, index) => {
    const first = year.add({ months: index });
    const last = first.add({ months: 1 }).subtract({ days: 1 });
    const text = formatDate(first, state.locale, { month: 'short' });
    return periodCell(context, 'month', first, last, text, monthCellName(first, state.locale, text));
  });
  const end = year.add({ years: 1 }).subtract({ days: 1 });
  return {
    heading: yearText(year, state.locale),
    grids: [{ id: `${state.id}-grid-0`, label: yearText(year, state.locale), weeks: rows(cells) }],
    weekdays: [],
    first: nativeDay(year),
    last: nativeDay(end),
  };
}

function yearView(context: Context, labels: CalendarLabels): Shown {
  const { state } = context;
  const focus = displayDay(state.focusedDate, state.locale);
  const startYear = pageStartYear(focus.year);
  const cells = Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
    const first = focus.set({ year: startYear + index, month: 1, day: 1 });
    const last = first.add({ years: 1 }).subtract({ days: 1 });
    const text = yearText(first, state.locale);
    return periodCell(context, 'year', first, last, text, text);
  });
  const firstDay = focus.set({ year: startYear, month: 1, day: 1 });
  const lastDay = firstDay.add({ years: YEARS_PER_PAGE }).subtract({ days: 1 });
  const first = cells[0];
  const last = cells[YEARS_PER_PAGE - 1];
  return {
    heading: labels.periodRange(first?.text ?? '', last?.text ?? ''),
    grids: [{ id: `${state.id}-grid-0`, label: '', weeks: rows(cells) }],
    weekdays: [],
    first: nativeDay(firstDay),
    last: nativeDay(lastDay),
  };
}

/** Computes what is drawn: the heading, the weekday columns, the grids and whether paging is possible. */
export function buildLayout(state: CalendarState): CalendarLayout {
  const view: CalendarView = shownView(state);
  const labels = resolveLabels(state);
  const context: Context = {
    state,
    minKey: state.min == null ? Number.NEGATIVE_INFINITY : dayKey(state.min),
    maxKey: state.max == null ? Number.POSITIVE_INFINITY : dayKey(state.max),
    bounds: selectionBounds(state),
  };
  const shown =
    view === 'day' ? dayView(context, labels) : view === 'month' ? monthView(context) : yearView(context, labels);
  return {
    view,
    heading: shown.heading,
    headingId: `${state.id}-heading`,
    weekdays: shown.weekdays,
    grids: shown.grids,
    prevDisabled: dayKey(addDays(shown.first, -1)) < context.minKey,
    nextDisabled: dayKey(addDays(shown.last, 1)) > context.maxKey,
  };
}
