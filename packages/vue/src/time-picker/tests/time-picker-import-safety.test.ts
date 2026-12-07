// @vitest-environment node
import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/vue/time-picker in plain Node', () => {
  it('imports without a window or a document and exports its parts', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(Object.keys(entry).sort()).toEqual([
      'TimePickerContent',
      'TimePickerField',
      'TimePickerRoot',
      'TimePickerTrigger',
      'TimePickerTriggerIcon',
      'provideTimePickerConfig',
    ]);
  });
});
