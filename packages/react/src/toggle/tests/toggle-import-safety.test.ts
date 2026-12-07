// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/toggle import safety', () => {
  it('imports in plain Node, without window or document, and exports the Toggle', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry)).toEqual(['Toggle']);
    expect(entry.Toggle.displayName).toBe('Toggle');
  });
});
