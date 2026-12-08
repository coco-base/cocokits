import type { CalendarLabels } from './calendar.types';

/**
 * The built-in English texts of the calendar. A given label replaces one key.
 *
 * @example
 * CALENDAR_LABELS.chooseMonthAndYear('December 2026'); // 'December 2026, choose month and year'
 */
export const CALENDAR_LABELS: CalendarLabels = {
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Previous 24 years',
  nextYears: 'Next 24 years',
  startDate: 'Start date',
  endDate: 'End date',
  chooseMonthAndYear: (period) => `${period}, choose month and year`,
  chooseDate: (period) => `${period}, choose date`,
  periodRange: (start, end) => `${start} – ${end}`,
};
