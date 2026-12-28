import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type CckCalendarView, type DateRange } from '../index';
import { cell, header, heading } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar models', () => {
  it('reports the value only when the user picks, never when the parent writes it', async () => {
    const user = userEvent.setup();
    const reports: unknown[] = [];
    const value = signal<Date | null>(new Date(2026, 11, 5));
    const { fixture } = await render(`<cck-calendar [value]="value()" (valueChange)="reports.push($event)" />`, {
      imports,
      componentProperties: { value, reports },
    });
    value.set(new Date(2026, 11, 20));
    await fixture.whenStable();
    expect(cell('2026-12-20').hasAttribute('data-selected')).toBe(true);
    expect(reports).toHaveLength(0);
    await user.click(cell('2026-12-21'));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toBeInstanceOf(Date);
  });

  it('keeps its own value when it is not bound', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" />`, { imports });
    await user.click(cell('2026-12-08'));
    expect(cell('2026-12-08').hasAttribute('data-selected')).toBe(true);
    await user.click(cell('2026-12-09'));
    expect(cell('2026-12-08').hasAttribute('data-selected')).toBe(false);
  });

  it('writes the value of a two-way binding', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(null);
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    await user.click(cell('2026-12-08'));
    expect(value()).toEqual(new Date(2026, 11, 8));
  });

  it('reports the focused date and the view only for a user change', async () => {
    const user = userEvent.setup();
    const active: Date[] = [];
    const views: CckCalendarView[] = [];
    const focused = signal<Date | undefined>(undefined);
    const view = signal<CckCalendarView>('day');
    const { fixture } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [focusedValue]="focused()" (focusedValueChange)="active.push($event)" [view]="view()" (viewChange)="views.push($event)" />`,
      { imports, componentProperties: { focused, view, active, views } },
    );
    focused.set(new Date(2027, 0, 10));
    view.set('month');
    await fixture.whenStable();
    expect(heading()).toBe('2027');
    expect(active).toHaveLength(0);
    expect(views).toHaveLength(0);
    await user.click(header('next-trigger'));
    expect(active).toHaveLength(1);
    expect(active[0]).toBeInstanceOf(Date);
    await user.click(header('view-trigger'));
    expect(views).toEqual(['day']);
  });

  it('accepts ISO strings for min, max and the start, and ignores a wrong string', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" min="2026-12-03" max="2026-12-20T10:00:00" />`, {
      imports,
    });
    expect(cell('2026-12-02').getAttribute('aria-disabled')).toBe('true');
    expect(cell('2026-12-03').getAttribute('aria-disabled')).toBeNull();
    expect(cell('2026-12-20').getAttribute('aria-disabled')).toBeNull();
    expect(cell('2026-12-21').getAttribute('aria-disabled')).toBe('true');
  });

  it('ignores a string that is no date', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" min="soon" />`, { imports });
    expect(cell('2026-12-01').getAttribute('aria-disabled')).toBeNull();
  });

  it('starts on the value, else the start date', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" [value]="value" />`, {
      imports,
      componentProperties: { value: new Date(2027, 2, 9) },
    });
    expect(heading()).toBe('March 2027');
  });

  it('reports a range as two Date values once, and keeps the time of the old range', async () => {
    const user = userEvent.setup();
    const reports: DateRange[] = [];
    await render(`<cck-range-calendar [value]="value" (valueChange)="reports.push($event)" />`, {
      imports,
      componentProperties: {
        value: { start: new Date(2026, 11, 2, 9, 15), end: new Date(2026, 11, 4, 17, 45) },
        reports,
      },
    });
    await user.click(cell('2026-12-10'));
    expect(reports).toHaveLength(0);
    await user.click(cell('2026-12-12'));
    expect(reports).toHaveLength(1);
    expect(reports[0]?.start).toEqual(new Date(2026, 11, 10, 9, 15));
    expect(reports[0]?.end).toEqual(new Date(2026, 11, 12, 17, 45));
  });

  it.each([
    {
      name: 'a date before min',
      active: new Date(2026, 11, 5),
      min: '2026-12-10',
      max: '2026-12-30',
      stop: '2026-12-10',
    },
    {
      name: 'a date after max',
      active: new Date(2026, 11, 25),
      min: '2026-12-01',
      max: '2026-12-12',
      stop: '2026-12-12',
    },
  ])('clamps a focusedValue of the parent to min and max: $name, cck-calendar', async ({ active, min, max, stop }) => {
    const reports: Date[] = [];
    await render(
      `<cck-calendar [focusedValue]="active" [min]="min" [max]="max" (focusedValueChange)="reports.push($event)" aria-label="Date" />`,
      {
        imports,
        componentProperties: { active, min, max, reports },
      },
    );
    expect(cell(stop).getAttribute('tabindex')).toBe('0');
    expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
    expect(reports).toHaveLength(0);
  });

  it('clamps the focusedValue of the parent again when max is tightened later, cck-calendar', async () => {
    const max = signal<string>('2026-12-30');
    const active = signal<Date | undefined>(new Date(2026, 11, 20));
    const reports: Date[] = [];
    const { fixture } = await render(
      `<cck-calendar [focusedValue]="active()" [min]="'2026-12-01'" [max]="max()" (focusedValueChange)="reports.push($event)" aria-label="Date" />`,
      { imports, componentProperties: { active, max, reports } },
    );
    expect(cell('2026-12-20').getAttribute('tabindex')).toBe('0');
    max.set('2026-12-12');
    await fixture.whenStable();
    expect(cell('2026-12-12').getAttribute('tabindex')).toBe('0');
    expect(active()).toEqual(new Date(2026, 11, 20));
    expect(reports).toHaveLength(0);
  });
});
