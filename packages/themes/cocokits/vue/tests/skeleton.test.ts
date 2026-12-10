// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Skeleton, type SkeletonProps } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const { shape, animation } = cocokitsThemeConfig.components.skeleton;

function mountSkeleton(
  props: Partial<SkeletonProps> = {},
  overrides?: Record<string, Record<string, string>>,
): HTMLElement {
  render(themed(() => h(Skeleton, { 'data-testid': 'skeleton', ...props }), overrides));
  return screen.getByTestId('skeleton');
}

describe('theme Skeleton', () => {
  it('renders the config defaults, the class and aria-hidden', () => {
    const el = mountSkeleton();
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('data-shape')).toBe('text');
    expect(el.getAttribute('data-animation')).toBe('pulse');
    expect(el.classList.contains('cck-skeleton')).toBe(true);
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it.each(shape.values)('moves data-shape to %s', (value) => {
    expect(mountSkeleton({ shape: value }).getAttribute('data-shape')).toBe(value);
  });

  it.each(animation.values)('moves data-animation to %s', (value) => {
    expect(mountSkeleton({ animation: value }).getAttribute('data-animation')).toBe(value);
  });

  it('removes an attribute with null', () => {
    const el = mountSkeleton({ shape: null, animation: null });
    expect(el.hasAttribute('data-shape')).toBe(false);
    expect(el.hasAttribute('data-animation')).toBe(false);
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    const overrides = { skeleton: { animation: 'none', shape: 'circle' } };
    const el = mountSkeleton({}, overrides);
    expect(el.getAttribute('data-shape')).toBe('circle');
    expect(el.getAttribute('data-animation')).toBe('none');
    cleanup();
    expect(mountSkeleton({ shape: 'rectangle' }, overrides).getAttribute('data-shape')).toBe('rectangle');
  });

  it('renders no theme attribute named shape or animation on the element', () => {
    const el = mountSkeleton({ shape: 'circle' });
    expect(el.hasAttribute('shape')).toBe(false);
    expect(el.hasAttribute('animation')).toBe(false);
  });
});
