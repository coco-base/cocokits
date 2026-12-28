import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckCalendarImports, type CckCalendarDay } from '@cocokits/angular/calendar';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { describe, expect, it } from 'vitest';
import { CckCalendarCellTriggerTheme, type CckCalendarDayTone } from '../src/index';
import { providers } from './helpers';

const cell = (iso: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-value="${iso}"]`);
  if (!element) throw new Error(`no cell ${iso}`);
  return element;
};

@Component({
  imports: [CckCalendarImports, CckCalendarCellTriggerTheme],
  template: `
    <cck-calendar defaultFocusedValue="2026-12-05" aria-label="Calendar">
      <button cckCalendarCellTrigger [dayTone]="tone()" *cckCalendarCellDef="let c">{{ c.text }}</button>
    </cck-calendar>
  `,
})
class Own {
  readonly tone = signal<CckCalendarDayTone | null | undefined>(undefined);
}

@Component({
  imports: [CckCalendarImports, CckCalendarCellTriggerTheme],
  template: `
    <cck-calendar defaultFocusedValue="2026-12-05" aria-label="Calendar" [dayConfig]="config">
      <button cckCalendarCellTrigger dayTone="holiday" *cckCalendarCellDef="let c">{{ c.text }}</button>
    </cck-calendar>
  `,
})
class Static {
  readonly config = (day: CckCalendarDay) => (day.iso === '2026-12-25' ? { tone: 'holiday' } : undefined);
}

describe('theme directive on the calendar day button', () => {
  const option = cocokitsThemeConfig.components.calendar.dayTone;

  it('has a dayTone option on the cell trigger with the holiday tone and no default', () => {
    expect(option.attrName).toBe('day-tone');
    expect(option.values).toEqual(['holiday']);
    expect(option.default).toBeNull();
  });

  it('renders no attribute by default, on a button you write', async () => {
    await render(Own, { providers });
    expect(cell('2026-12-05').hasAttribute('data-day-tone')).toBe(false);
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });

  it('renders data-day-tone for every value, and removes it with null or undefined', async () => {
    const { fixture } = await render(Own, { providers });
    for (const value of option.values) {
      fixture.componentInstance.tone.set(value);
      await fixture.whenStable();
      expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe(value);
      expect(cell('2026-12-06').getAttribute('data-day-tone')).toBe(value);
    }
    fixture.componentInstance.tone.set(null);
    await fixture.whenStable();
    expect(cell('2026-12-05').hasAttribute('data-day-tone')).toBe(false);
    fixture.componentInstance.tone.set(undefined);
    await fixture.whenStable();
    expect(cell('2026-12-05').hasAttribute('data-day-tone')).toBe(false);
  });

  it('keeps no option as an attribute, and the button behaviour', async () => {
    await render(Static, { providers });
    expect(document.querySelectorAll('[daytone], [dayTone]')).toHaveLength(0);
    expect(cell('2026-12-05').getAttribute('type')).toBe('button');
    expect(cell('2026-12-05').getAttribute('aria-label')).toContain('2026');
  });

  it('takes the tone of the day config and the own input, on different days', async () => {
    await render(Static, { providers });
    expect(cell('2026-12-25').getAttribute('data-day-tone')).toBe('holiday');
    expect(cell('2026-12-24').getAttribute('data-day-tone')).toBe('holiday');
  });

  it('renders the tone of the day config in the default layout, with no directive of ours', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Calendar" [dayConfig]="config" />`, {
      imports: [...CckCalendarImports],
      providers,
      componentProperties: {
        config: (day: CckCalendarDay) => (day.iso === '2026-12-25' ? { tone: 'holiday' } : undefined),
      },
    });
    expect(cell('2026-12-25').getAttribute('data-day-tone')).toBe('holiday');
    expect(cell('2026-12-24').hasAttribute('data-day-tone')).toBe(false);
  });

  it('renders no theme data-* without a theme provider', async () => {
    await render(Static, { providers: [] });
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });

  it('lets a provider override win over the default, and the own input over the override', async () => {
    const overrides = [...providers, provideCckTheme(cocokitsThemeConfig, { calendar: { dayTone: 'holiday' } })];
    await render(Own, { providers: overrides });
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
  });
});
