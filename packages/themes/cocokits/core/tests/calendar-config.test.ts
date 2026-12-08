import { defineAnatomy, resolveItemThemeAttrs, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig calendar', () => {
  const options = cocokitsThemeConfig.components.calendar;
  const anatomy = defineAnatomy({
    block: 'calendar',
    parts: {
      root: { name: 'Root', description: 'The root.' },
      grid: { name: 'Grid', description: 'The grid.' },
      cellTrigger: { name: 'CellTrigger', description: 'A day.' },
    },
  });

  it('has one option, dayTone, on the cell trigger, with no default, and no size option', () => {
    expect(Object.keys(options)).toEqual(['dayTone', 'icons']);
    expect(options.dayTone.attrName).toBe('day-tone');
    expect(options.dayTone.values).toEqual(['holiday']);
    expect(options.dayTone.default).toBeNull();
    expect(options.dayTone.partNames).toEqual(['cellTrigger']);
  });

  it('names the three icons of the header', () => {
    expect(options.icons).toEqual({
      prevTrigger: 'chevron-left',
      nextTrigger: 'chevron-right',
      viewTriggerIcon: 'chevron-down',
    });
  });

  it('renders no attribute by default and data-day-tone on the cell trigger only for a value', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved).toEqual({ root: {}, grid: {}, cellTrigger: {} });
    const toned = resolveThemeAttrs(cocokitsThemeConfig, anatomy, { dayTone: 'holiday' });
    expect(toned.cellTrigger).toEqual({ 'data-day-tone': 'holiday' });
    expect(toned.root).toEqual({});
    expect(toned.grid).toEqual({});
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { dayTone: null }).cellTrigger).toEqual({});
  });

  it('takes the tone of a day config over the own option, and drops a tone the theme does not list', () => {
    const resolve = (item: string | undefined, own?: string): unknown =>
      resolveItemThemeAttrs(cocokitsThemeConfig, anatomy, 'cellTrigger', { dayTone: item }, { dayTone: own }, {});
    expect(resolve('holiday')).toEqual({ 'data-day-tone': 'holiday' });
    expect(resolve(undefined, 'holiday')).toEqual({ 'data-day-tone': 'holiday' });
    expect(resolve(undefined)).toEqual({});
  });
});
