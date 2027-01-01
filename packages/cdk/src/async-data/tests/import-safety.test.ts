import { describe, expect, it } from 'vitest';

describe('@cocokits/cdk/async-data import safety', () => {
  it('imports in node without window or document', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'createAsyncData',
      'createLoadingAnnouncer',
      'initialAsyncDataState',
      'isLoading',
    ]);
  });
});
