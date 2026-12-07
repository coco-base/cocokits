// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/toggle-group import safety', () => {
  it('imports in plain Node, without window or document, and exports the group and its config provider', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual(['ToggleGroup', 'ToggleGroupConfigProvider']);
    expect(entry.ToggleGroup.displayName).toBe('ToggleGroup');
  });
});
