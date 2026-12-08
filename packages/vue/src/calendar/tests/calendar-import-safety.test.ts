// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/vue/calendar import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual(
      [
        'CalendarCell',
        'CalendarCellTrigger',
        'CalendarGrid',
        'CalendarGridBody',
        'CalendarGridHead',
        'CalendarHeadCell',
        'CalendarHeader',
        'CalendarHeading',
        'CalendarNext',
        'CalendarPrev',
        'CalendarRoot',
        'CalendarViewTrigger',
        'CalendarViewTriggerIcon',
        'RangeCalendarRoot',
        'provideCalendarConfig',
      ].sort(),
    );
  });
});
