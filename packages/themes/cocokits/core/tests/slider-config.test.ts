import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { themeActiveColorModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig slider', () => {
  const options = cocokitsThemeConfig.components.slider;
  const anatomy = defineAnatomy({ block: 'slider', parts: { root: { name: 'Root', description: 'The root.' } } });
  const colors = themeActiveColorModes.filter((mode) => mode !== 'neutral');

  it.each([
    ['size', 'size', 'md', ['sm', 'md', 'lg']],
    ['color', 'cck-color', 'brand', colors],
  ] as const)('%s renders data-%s on the root, defaults to %s', (option, attrName, fallback, values) => {
    expect(options[option].attrName).toBe(attrName);
    expect(options[option].default).toBe(fallback);
    expect(options[option].values).toEqual(values);
    expect(options[option].partNames).toEqual(['root']);
    expect(options[option].description).toBeTruthy();
  });

  it('has only the two options, and none has a parent option', () => {
    expect(Object.keys(options)).toEqual(['size', 'color']);
  });

  it('resolves the defaults, an own option and null', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy).root).toEqual({
      'data-size': 'md',
      'data-cck-color': 'brand',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: 'lg', color: 'danger' }).root).toEqual({
      'data-size': 'lg',
      'data-cck-color': 'danger',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: 'sm', color: null }).root).toEqual({
      'data-size': 'sm',
    });
  });

  it('types the options as unions of their values', () => {
    expectTypeOf(options.size.values).toEqualTypeOf<readonly ['sm', 'md', 'lg']>();
    expectTypeOf(options.color.default).toEqualTypeOf<
      'brand' | 'info' | 'success' | 'warning' | 'danger' | 'contrast'
    >();
  });
});
