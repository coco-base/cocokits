// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/time-field import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'TimeField',
      'TimeFieldConfigProvider',
      'TimeFieldRoot',
      'TimeFieldSegment',
    ]);
    expect(entry.TimeField.Root.displayName).toBe('TimeField.Root');
  });
});
