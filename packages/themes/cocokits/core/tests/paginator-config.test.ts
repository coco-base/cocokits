import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { paginatorSizeDefaultMode, paginatorSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig paginator', () => {
  const options = cocokitsThemeConfig.components.paginator;
  const anatomy = defineAnatomy({
    block: 'paginator',
    parts: {
      root: { name: 'Root', description: 'The paginator.' },
      pageSize: { name: 'Page size', description: 'The page-size control.' },
      item: { name: 'Item', description: 'A page item.' },
    },
  });

  it('has the size option on the root only, from the generated modes, default sm', () => {
    expect(Object.keys(options)).toEqual(['size', 'icons']);
    expect(options.size.attrName).toBe('size');
    expect(options.size.values).toBe(paginatorSizeModes);
    expect(options.size.values).toEqual(['sm', 'md']);
    expect(options.size.default).toBe(paginatorSizeDefaultMode);
    expect(options.size.default).toBe('sm');
    expect(options.size.partNames).toEqual(['root']);
  });

  it('renders data-size on the root and no attribute on the pageSize part or an item', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved.root).toEqual({ 'data-size': 'sm' });
    expect(resolved.pageSize).toEqual({});
    expect(resolved.item).toEqual({});
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: 'md' }).root).toEqual({ 'data-size': 'md' });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { size: null }).root).toEqual({});
  });
});
