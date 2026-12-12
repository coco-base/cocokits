import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { treeSizeDefaultMode, treeSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig tree', () => {
  const options = cocokitsThemeConfig.components.tree;
  const anatomy = defineAnatomy({
    block: 'tree',
    parts: {
      root: { name: 'Root', description: 'The root.' },
      item: { name: 'Item', description: 'A node.' },
      itemIndicator: { name: 'Item indicator', description: 'The open sign.' },
    },
  });

  it('has a size on the root and a color on the item, defaults md and default', () => {
    expect(Object.keys(options)).toEqual(['size', 'color', 'icons']);
    expect(options.size.attrName).toBe('size');
    expect(options.size.default).toBe('md');
    expect(options.size.values).toEqual(['sm', 'md', 'lg']);
    expect(options.size.partNames).toEqual(['root']);
    expect(options.color.attrName).toBe('color');
    expect(options.color.default).toBe('default');
    expect(options.color.values).toEqual(['default', 'danger']);
    expect(options.color.partNames).toEqual(['item']);
  });

  it('takes the size modes from the generated token modes and names the indicator icon', () => {
    expect(options.size.values).toBe(treeSizeModes);
    expect(options.size.default).toBe(treeSizeDefaultMode);
    expect(options.icons).toEqual({ itemIndicator: 'chevron-down', itemCheckbox: 'check' });
  });

  it('resolves the default, an own value and null, each on its own part only', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved.root).toEqual({ 'data-size': 'md' });
    expect(resolved.item).toEqual({ 'data-color': 'default' });
    expect(resolved.itemIndicator).toEqual({});
    const own = resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: 'lg', color: 'danger' });
    expect(own.root).toEqual({ 'data-size': 'lg' });
    expect(own.item).toEqual({ 'data-color': 'danger' });
    const none = resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: null, color: null });
    expect(none.root).toEqual({});
    expect(none.item).toEqual({});
  });
});
