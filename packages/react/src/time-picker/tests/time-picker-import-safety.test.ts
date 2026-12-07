// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/time-picker import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'TimePicker',
      'TimePickerConfigProvider',
      'TimePickerContent',
      'TimePickerField',
      'TimePickerRoot',
      'TimePickerTrigger',
      'TimePickerTriggerIcon',
    ]);
    expect(entry.TimePicker.Root.displayName).toBe('TimePicker.Root');
    expect(entry.TimePicker.Content.displayName).toBe('TimePicker.Content');
  });
});
