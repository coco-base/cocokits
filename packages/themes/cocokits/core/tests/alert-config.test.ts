import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { alertSizeDefaultMode, alertSizeModes, themeActiveColorModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig alert', () => {
  const { alert } = cocokitsThemeConfig.components;
  const anatomy = defineAnatomy({ block: 'alert', parts: { root: { name: 'Root', description: 'The alert.' } } });

  it('has the variants soft, solid and outline on the root, soft by default', () => {
    expect(alert.variant).toMatchObject({
      attrName: 'variant',
      values: ['soft', 'solid', 'outline'],
      default: 'soft',
      partNames: ['root'],
    });
    expectTypeOf(alert.variant.values).toEqualTypeOf<readonly ['soft', 'solid', 'outline']>();
  });

  it('takes the colors from the Active Color modes, neutral by default', () => {
    expect(alert.color).toMatchObject({ attrName: 'cck-color', default: 'neutral', partNames: ['root'] });
    expect(alert.color.values).toBe(themeActiveColorModes);
  });

  it('takes the sizes sm, md and lg from the generated token modes, md by default', () => {
    expect(alert.size).toMatchObject({ attrName: 'size', default: 'md', partNames: ['root'] });
    expect(alert.size.values).toBe(alertSizeModes);
    expect(alert.size.values).toEqual(['sm', 'md', 'lg']);
    expect(alert.size.default).toBe(alertSizeDefaultMode);
  });

  it('has no other option', () => {
    expect(Object.keys(alert)).toEqual(['variant', 'color', 'size']);
  });

  it('resolves the defaults to data attributes on the root', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy).root).toEqual({
      'data-variant': 'soft',
      'data-cck-color': 'neutral',
      'data-size': 'md',
    });
  });

  it('lets an own option win and null remove', () => {
    expect(
      resolveThemeAttrs(cocokitsThemeConfig, anatomy, { variant: 'outline', color: 'danger', size: null }).root,
    ).toEqual({ 'data-variant': 'outline', 'data-cck-color': 'danger' });
  });
});
