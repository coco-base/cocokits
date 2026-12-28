import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { provideCckTheme } from '@cocokits/angular-core';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { defineThemeConfig } from '@cocokits/shared';
import { CckCalendarImports } from '../index';
import { cell } from './helpers';

const imports = [...CckCalendarImports];

// An option on every part of the anatomy, and a day tone on the cell trigger.
const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    [calendarAnatomy.block]: {
      probe: {
        attrName: 'probe',
        values: ['on'],
        default: 'on',
        partNames: Object.keys(calendarAnatomy.parts) as never,
      },
      dayTone: { attrName: 'day-tone', values: ['holiday'], default: null, partNames: ['cellTrigger'] },
    },
  },
});

const dayConfig = (day: { iso: string }): { tone: string; description: string } | undefined =>
  day.iso === '2026-12-08' ? { tone: 'holiday', description: 'Holiday' } : undefined;

const roots = [
  { name: 'calendar', tag: 'cck-calendar' },
  { name: 'range calendar', tag: 'cck-range-calendar' },
];

describe('Calendar theme', () => {
  it.each(roots)('puts the theme attribute on every part of the $name', async ({ tag }) => {
    await render(`<${tag} defaultFocusedValue="2026-12-05" aria-label="Date" [dayConfig]="dayConfig" />`, {
      imports,
      providers: [provideCckTheme(themeConfig)],
      componentProperties: { dayConfig },
    });
    for (const [part, className] of Object.entries(calendarAnatomy.classes)) {
      const elements = document.querySelectorAll(`.${className}`);
      expect(elements.length, part).toBeGreaterThan(0);
      for (const element of elements) expect(element.getAttribute('data-probe'), `${part}: ${className}`).toBe('on');
    }
    expect(cell('2026-12-08').getAttribute('data-day-tone')).toBe('holiday');
  });

  it('puts no theme attribute on a calendar without a theme', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" [dayConfig]="dayConfig" />`, {
      imports,
      componentProperties: { dayConfig },
    });
    expect(document.querySelector('[data-probe], [data-day-tone]')).toBeNull();
  });
});
