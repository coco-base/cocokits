// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/date-picker import safety', () => {
  // The first import compiles the whole entry graph on a cold cache; that takes more than 15 s.
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'DatePicker',
      'DatePickerCalendar',
      'DatePickerConfigProvider',
      'DatePickerContent',
      'DatePickerField',
      'DatePickerRoot',
      'DatePickerSegment',
      'DatePickerSeparator',
      'DatePickerTrigger',
      'DatePickerTriggerIcon',
      'DateRangePicker',
      'DateRangePickerRoot',
    ]);
    expect(entry.DatePicker.Root.displayName).toBe('DatePicker.Root');
    expect(entry.DateRangePicker.Root.displayName).toBe('DateRangePicker.Root');
    expect(Object.keys(entry.DatePicker).sort()).toEqual(
      ['Calendar', 'Content', 'Field', 'Root', 'Segment', 'Separator', 'Trigger', 'TriggerIcon'].sort(),
    );
  }, 60_000);
});
