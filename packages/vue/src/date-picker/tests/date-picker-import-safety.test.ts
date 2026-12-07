// @vitest-environment node
import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/vue/date-picker in plain Node', () => {
  it('imports without a window or a document and exports its parts', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(Object.keys(entry).sort()).toEqual([
      'DatePickerCalendar',
      'DatePickerContent',
      'DatePickerField',
      'DatePickerInput',
      'DatePickerRoot',
      'DatePickerSeparator',
      'DatePickerTrigger',
      'DatePickerTriggerIcon',
      'DateRangePickerRoot',
      'provideDatePickerConfig',
    ]);
  });
});
