import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/machines/tree', () => {
  it('loads its entry point', () => {
    expect(entry).toBeDefined();
  });
});
