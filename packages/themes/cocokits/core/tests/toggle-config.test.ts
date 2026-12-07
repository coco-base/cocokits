import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { themeActiveColorModes, toggleSizeDefaultMode, toggleSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig, optionParents } from '../src/index';

const toggleAnatomy = defineAnatomy({
  block: 'toggle',
  parts: { root: { name: 'Root', description: 'The pressed button.' } },
});
const groupAnatomy = defineAnatomy({
  block: 'toggle-group',
  parts: { root: { name: 'Root', description: 'The group.' } },
});

describe('cocokitsThemeConfig toggle', () => {
  const options = cocokitsThemeConfig.components.toggle;

  it.each([
    ['variant', 'variant', 'outline', ['outline', 'basic']],
    ['color', 'cck-color', 'neutral', ['brand', 'neutral', 'info', 'success', 'warning', 'danger', 'contrast']],
    ['size', 'size', 'md', ['sm', 'md', 'lg']],
  ] as const)('%s renders data-%s on the root only, defaults to %s', (option, attrName, fallback, values) => {
    expect(options[option].attrName).toBe(attrName);
    expect(options[option].default).toBe(fallback);
    expect(options[option].values).toEqual(values);
    expect(options[option].partNames).toEqual(['root']);
  });

  it('takes the color values and the size modes from the generated token modes', () => {
    expect(options.color.values).toBe(themeActiveColorModes);
    expect(options.size.values).toBe(toggleSizeModes);
    expect(options.size.default).toBe(toggleSizeDefaultMode);
  });

  it('resolves the defaults, an own option and null', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, toggleAnatomy).root).toEqual({
      'data-variant': 'outline',
      'data-cck-color': 'neutral',
      'data-size': 'md',
    });
    expect(
      resolveThemeAttrs(cocokitsThemeConfig, toggleAnatomy, { variant: 'basic', color: 'danger', size: null }).root,
    ).toEqual({ 'data-variant': 'basic', 'data-cck-color': 'danger' });
  });
});

describe('cocokitsThemeConfig toggle-group', () => {
  const options = cocokitsThemeConfig.components['toggle-group'];

  it('has the color and the size, both off until given, on the root', () => {
    expect(options.color).toMatchObject({ attrName: 'cck-color', default: null, partNames: ['root'] });
    expect(options.size).toMatchObject({ attrName: 'size', default: null, partNames: ['root'] });
    expect(options.color.values).toBe(themeActiveColorModes);
    expect(options.size.values).toBe(toggleSizeModes);
  });

  it('renders nothing until an option is given, then the attribute on the root', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, groupAnatomy).root).toEqual({});
    expect(resolveThemeAttrs(cocokitsThemeConfig, groupAnatomy, { size: 'sm', color: 'info' }).root).toEqual({
      'data-size': 'sm',
      'data-cck-color': 'info',
    });
  });

  it('is the parent of the Toggle size and color', () => {
    expect(optionParents.toggle).toEqual({ size: ['toggle-group'], color: ['toggle-group'] });
  });
});
