import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type DateRange } from '../index';
import { cell, must } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar value', () => {
  it('[(value)] reads and writes the day', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(new Date(2026, 11, 5));
    await render(`<cck-calendar [(value)]="value" aria-label="Date" />`, { imports, componentProperties: { value } });
    expect(cell('2026-12-05').hasAttribute('data-selected')).toBe(true);
    await user.click(cell('2026-12-08'));
    expect(value()).toEqual(new Date(2026, 11, 8));
  });

  it('[(value)] reads and writes the range', async () => {
    const user = userEvent.setup();
    const value = signal<DateRange | null>({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 7) });
    await render(`<cck-range-calendar [(value)]="value" aria-label="Trip" />`, {
      imports,
      componentProperties: { value },
    });
    expect(cell('2026-12-06').hasAttribute('data-selected')).toBe(true);
    await user.click(cell('2026-12-10'));
    await user.click(cell('2026-12-12'));
    expect(value()).toEqual({ start: new Date(2026, 11, 10), end: new Date(2026, 11, 12) });
  });

  it('writing the value from code emits no valueChange', async () => {
    const reports: unknown[] = [];
    const day = signal<Date | null>(null);
    const range = signal<DateRange | null>(null);
    const { fixture } = await render(
      `<cck-calendar [value]="day()" (valueChange)="reports.push($event)" aria-label="Date" />
       <cck-range-calendar [value]="range()" (valueChange)="reports.push($event)" aria-label="Trip" />`,
      { imports, componentProperties: { day, range, reports } },
    );
    day.set(new Date(2026, 11, 5));
    range.set({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 7) });
    await fixture.whenStable();
    expect(document.querySelectorAll('[data-value="2026-12-05"][data-selected]')).toHaveLength(2);
    expect(reports).toEqual([]);
  });

  it('a static `value` attribute does not stay on the host', async () => {
    await render(`<cck-calendar value="" aria-label="Date" />`, { imports });
    expect(must(document.querySelector('cck-calendar')).hasAttribute('value')).toBe(false);
  });

  it('picking the selected day again emits nothing', async () => {
    const user = userEvent.setup();
    const reports: unknown[] = [];
    await render(`<cck-calendar [value]="value" (valueChange)="reports.push($event)" aria-label="Date" />`, {
      imports,
      componentProperties: { value: new Date(2026, 11, 5), reports },
    });
    await user.click(cell('2026-12-05'));
    expect(reports).toEqual([]);
  });
});
