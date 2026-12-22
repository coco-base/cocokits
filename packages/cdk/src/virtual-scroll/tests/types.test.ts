import { describe, expectTypeOf, it } from 'vitest';
import type { VirtualScrollOptions } from '../index';

const base = { getScrollElement: () => null, getCount: () => 0, onWindowChange: () => undefined };

describe('VirtualScrollOptions', () => {
  it('accepts the fixed and the measured shape and refuses both sizes together', () => {
    expectTypeOf({ ...base, itemSize: 32 }).toExtend<VirtualScrollOptions>();
    expectTypeOf({ ...base, estimatedItemSize: 32, getRenderedItems: () => [] }).toExtend<VirtualScrollOptions>();
    expectTypeOf({
      ...base,
      itemSize: 32,
      estimatedItemSize: 32,
      getRenderedItems: () => [],
    }).not.toExtend<VirtualScrollOptions>();
    expectTypeOf({ ...base, estimatedItemSize: 32 }).not.toExtend<VirtualScrollOptions>();
  });
});
