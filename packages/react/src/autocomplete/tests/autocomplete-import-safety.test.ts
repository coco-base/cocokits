// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/autocomplete import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    const parts = [
      'Root',
      'Input',
      'Clear',
      'Content',
      'Item',
      'ItemText',
      'ItemIndicator',
      'Group',
      'GroupLabel',
      'Separator',
      'Empty',
      'OptionLeading',
      'OptionDescription',
    ];
    expect(Object.keys(entry).sort()).toEqual(
      ['Autocomplete', 'AutocompleteConfigProvider', ...parts.map((part) => `Autocomplete${part}`)].sort(),
    );
    expect(Object.keys(entry.Autocomplete).sort()).toEqual([...parts].sort());
    for (const part of parts) {
      const exported = entry[`Autocomplete${part}` as keyof typeof entry];
      expect(entry.Autocomplete[part as keyof typeof entry.Autocomplete]).toBe(exported);
      expect((exported as { displayName: string }).displayName).toBe(`Autocomplete.${part}`);
    }
  });
});
