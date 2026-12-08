// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/alert import safety', () => {
  it('imports in plain Node and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Alert',
      'AlertActions',
      'AlertContent',
      'AlertDescription',
      'AlertIcon',
      'AlertRoot',
      'AlertTitle',
    ]);
    expect(entry.Alert.Root).toBe(entry.AlertRoot);
    expect(entry.Alert.Icon).toBe(entry.AlertIcon);
    expect(entry.Alert.Content).toBe(entry.AlertContent);
    expect(entry.Alert.Title).toBe(entry.AlertTitle);
    expect(entry.Alert.Description).toBe(entry.AlertDescription);
    expect(entry.Alert.Actions).toBe(entry.AlertActions);
  });
});
