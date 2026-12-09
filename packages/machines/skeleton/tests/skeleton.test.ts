import { describe, expect, it } from 'vitest';
import { getSkeletonProps, skeletonAnatomy, skeletonMeta } from '../index';

describe('getSkeletonProps', () => {
  it('has the block class on the anatomy root', () => {
    expect(skeletonAnatomy.classes).toEqual({ root: 'cck-skeleton' });
  });

  it('returns the class and hides the root from assistive technology', () => {
    expect(getSkeletonProps()).toEqual({ root: { class: 'cck-skeleton', 'aria-hidden': 'true' } });
  });

  it('declares no data attribute, role or keyboard, and a span by default', () => {
    expect(skeletonMeta.dataAttrs).toEqual({ root: [] });
    expect(skeletonMeta.roles.root).toBeNull();
    expect(skeletonMeta.keyboard).toEqual([]);
    expect(skeletonMeta.defaultElements).toEqual({ root: 'span' });
    expect(skeletonMeta.form).toContain('None');
  });

  it('is pure', () => {
    expect(getSkeletonProps()).toEqual(getSkeletonProps());
    expect(getSkeletonProps()).not.toBe(getSkeletonProps());
  });
});
