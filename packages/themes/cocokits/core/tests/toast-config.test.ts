import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig toast', () => {
  const anatomy = defineAnatomy({
    block: 'toast',
    parts: {
      viewport: { name: 'Viewport', description: 'The viewport.' },
      root: { name: 'Root', description: 'The toast.' },
    },
  });

  it('has the placement option on the viewport, six values, default bottom-end', () => {
    const { placement } = cocokitsThemeConfig.components.toast;
    expect(placement.attrName).toBe('placement');
    expect(placement.values).toEqual([
      'top-start',
      'top-center',
      'top-end',
      'bottom-start',
      'bottom-center',
      'bottom-end',
    ]);
    expect(placement.default).toBe('bottom-end');
    expect(placement.partNames).toEqual(['viewport']);
  });

  it('renders data-placement on the viewport only, and nothing for null', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy)).toEqual({
      viewport: { 'data-placement': 'bottom-end' },
      root: {},
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { placement: 'top-center' }).viewport).toEqual({
      'data-placement': 'top-center',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { placement: null }).viewport).toEqual({});
  });
});
