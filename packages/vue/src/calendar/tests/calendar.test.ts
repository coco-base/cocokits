import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/vue/calendar', () => {
  it('loads its entry point', () => {
    expect(entry).toBeDefined();
  });
});
