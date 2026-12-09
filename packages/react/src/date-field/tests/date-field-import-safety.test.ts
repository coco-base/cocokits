// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/date-field import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'DateField',
      'DateFieldConfigProvider',
      'DateFieldRoot',
      'DateFieldSegment',
    ]);
    expect(entry.DateField.Root.displayName).toBe('DateField.Root');
    expect(entry.DateField.Segment.displayName).toBe('DateField.Segment');
  });
});
