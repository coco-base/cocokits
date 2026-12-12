import { describe, expect, it } from 'vitest';
import { tableAnatomy, tableMeta } from '../index';

describe('tableMeta', () => {
  const parts = Object.keys(tableAnatomy.parts).sort();

  it('has a data-attr list, a role and an element for every part', () => {
    expect(Object.keys(tableMeta.dataAttrs).sort()).toEqual(parts);
    expect(Object.keys(tableMeta.roles).sort()).toEqual(parts);
    expect(Object.keys(tableMeta.defaultElements ?? {}).sort()).toEqual(parts);
  });

  it('uses native roles only', () => {
    expect(Object.values(tableMeta.roles).every((role) => role === null)).toBe(true);
  });

  it('describes every emitted data attribute, and only those', () => {
    const emitted = [...new Set(Object.values(tableMeta.dataAttrs).flat())].sort();
    expect(emitted).toEqual(Object.keys(tableMeta.dataAttrDetails ?? {}).sort());
  });

  it('declares data-parity on the row only', () => {
    expect(tableMeta.dataAttrs.row).toContain('data-parity');
    expect(tableMeta.dataAttrDetails?.['data-parity']?.values).toEqual(['even', 'odd']);
  });

  it('links the APG table pattern and lists the keyboard rows', () => {
    expect(tableMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/table/');
    expect(tableMeta.keyboard.map((row) => `${row.key} | ${row.context}`)).toEqual([
      'Tab / Shift+Tab | page',
      'Enter / Space | sort trigger',
      'Enter / Space | expand trigger',
    ]);
  });
});
