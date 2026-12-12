import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { tableSizeDefaultMode, tableSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig table', () => {
  const options = cocokitsThemeConfig.components.table;
  const anatomy = defineAnatomy({
    block: 'table',
    parts: {
      root: { name: 'Root', description: 'The root.' },
      row: { name: 'Row', description: 'A body row.' },
      cell: { name: 'Cell', description: 'A cell.' },
    },
  });

  it('has the nine options and the two icons', () => {
    expect(Object.keys(options)).toEqual([
      'size',
      'gridLines',
      'hoverEffect',
      'striped',
      'stickyHeader',
      'stickyFooter',
      'stickyFirstColumn',
      'stickyLastColumn',
      'color',
      'icons',
    ]);
    expect(options.icons).toEqual({ sortIndicator: 'chevron-down', expandTrigger: 'chevron-down' });
  });

  it('takes the size modes from the generated token modes, default md', () => {
    expect(options.size.values).toBe(tableSizeModes);
    expect(options.size.default).toBe(tableSizeDefaultMode);
    expect(options.size.values).toEqual(['sm', 'md', 'lg']);
    expect(options.size.partNames).toEqual(['root']);
  });

  it('has the grid lines and the flags on the root, the row color on the row', () => {
    expect(options.gridLines.values).toEqual(['rows', 'full', 'none']);
    expect(options.gridLines.default).toBe('rows');
    for (const flag of [
      options.hoverEffect,
      options.striped,
      options.stickyHeader,
      options.stickyFooter,
      options.stickyFirstColumn,
      options.stickyLastColumn,
    ]) {
      expect(flag.default).toBe(false);
      expect(flag.partNames).toEqual(['root']);
    }
    expect(options.color.values).toEqual(['success', 'warning', 'danger']);
    expect(options.color.default).toBeNull();
    expect(options.color.partNames).toEqual(['row']);
  });

  it('renders the defaults on the root and nothing on the row until a color is given', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved.root).toEqual({ 'data-size': 'md', 'data-grid-lines': 'rows' });
    expect(resolved.row).toEqual({});
    expect(resolved.cell).toEqual({});
  });

  it('describes the striped option as a flag on the root that is off by default', () => {
    expect(options.striped.attrName).toBe('striped');
    expect(options.striped.default).toBe(false);
  });

  it('renders each own value as its data attribute', () => {
    const own = resolveThemeAttrs(cocokitsThemeConfig, anatomy, {
      size: 'lg',
      gridLines: 'full',
      hoverEffect: true,
      striped: true,
      stickyHeader: true,
      stickyFooter: true,
      stickyFirstColumn: true,
      stickyLastColumn: true,
      color: 'danger',
    });
    expect(own.root).toEqual({
      'data-size': 'lg',
      'data-grid-lines': 'full',
      'data-hover-effect': '',
      'data-striped': '',
      'data-sticky-header': '',
      'data-sticky-footer': '',
      'data-sticky-first-column': '',
      'data-sticky-last-column': '',
    });
    expect(own.row).toEqual({ 'data-color': 'danger' });
  });
});
