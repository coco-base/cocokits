// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/calendar import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual(
      [
        'Calendar',
        'CalendarCell',
        'CalendarCellTrigger',
        'CalendarConfigProvider',
        'CalendarGrid',
        'CalendarGridBody',
        'CalendarGridHead',
        'CalendarHeadCell',
        'CalendarHeader',
        'CalendarHeading',
        'CalendarNextTrigger',
        'CalendarPrevTrigger',
        'CalendarRoot',
        'CalendarViewTrigger',
        'CalendarViewTriggerIcon',
        'RangeCalendar',
        'RangeCalendarRoot',
      ].sort(),
    );
    expect(entry.Calendar.Root.displayName).toBe('Calendar.Root');
    expect(entry.RangeCalendar.Root.displayName).toBe('RangeCalendar.Root');
  });
});
