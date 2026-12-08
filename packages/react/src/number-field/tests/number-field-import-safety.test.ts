// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/number-field import safety', () => {
  it('imports without window or document and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'NumberField',
      'NumberFieldConfigProvider',
      'NumberFieldDecrement',
      'NumberFieldIncrement',
      'NumberFieldInput',
      'NumberFieldRoot',
    ]);
    expect(entry.NumberField.Root.displayName).toBe('NumberField.Root');
    expect(Object.keys(entry.NumberField)).toEqual(['Root', 'Input', 'Increment', 'Decrement']);
  });
});
