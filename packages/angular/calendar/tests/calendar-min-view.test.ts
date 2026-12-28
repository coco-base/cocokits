import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { CckCalendarImports, type CckCalendar, type CckCalendarView, type CckRangeCalendar } from '../index';
import { cell, header, must } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar minView', () => {
  it('shows the month view and never the day view when minView is month', async () => {
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" minView="month" aria-label="Month" />`,
      {
        imports,
      },
    );
    const root = must(container.querySelector('cck-calendar'));
    expect(root.getAttribute('data-view')).toBe('month');
    expect(root.hasAttribute('minview')).toBe(false);
  });

  it('a click on a month sets the first day of it, keeps the view and writes the value', async () => {
    const selected = signal<Date | null>(new Date(2026, 5, 20, 13, 45));
    const { container } = await render(`<cck-calendar [(value)]="selected" minView="month" aria-label="Month" />`, {
      imports,
      componentProperties: { selected },
    });
    await userEvent.click(cell('2026-12-01', container));
    expect(selected()).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('month');
  });

  it('a click on a year with minView year sets January first and the view trigger does nothing', async () => {
    const selected = signal<Date | null>(null);
    const { container } = await render(
      `<cck-calendar [(value)]="selected" defaultFocusedValue="2026-12-05" minView="year" aria-label="Year" />`,
      { imports, componentProperties: { selected } },
    );
    const root = must(container.querySelector('cck-calendar'));
    expect(root.getAttribute('data-view')).toBe('year');
    const trigger = header('view-trigger', container);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger);
    expect(root.getAttribute('data-view')).toBe('year');
    await userEvent.click(cell('2024-01-01', container));
    expect(selected()).toEqual(new Date(2024, 0, 1));
    expect(root.getAttribute('data-view')).toBe('year');
  });

  it('a parent view smaller than minView is shown as minView and not written back', async () => {
    const view = signal<CckCalendarView | undefined>('day');
    const { container } = await render(
      `<cck-calendar [(view)]="view" defaultFocusedValue="2026-12-05" minView="month" aria-label="Month" />`,
      { imports, componentProperties: { view } },
    );
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('month');
    expect(view()).toBe('day');
  });

  it('keeps the day view by default', async () => {
    const { container } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Day" />`, {
      imports,
    });
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('day');
  });

  it('reports one Date, keeps focus on the clicked month cell and keeps the view', async () => {
    const reports: (Date | null)[] = [];
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" minView="month" aria-label="Month" (valueChange)="reports.push($event)" />`,
      { imports, componentProperties: { reports } },
    );
    await userEvent.click(cell('2026-12-01', container));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toBeInstanceOf(Date);
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-01');
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('month');
  });

  it('reports one Date and keeps focus on the clicked year cell with minView year', async () => {
    const reports: (Date | null)[] = [];
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" minView="year" aria-label="Year" (valueChange)="reports.push($event)" />`,
      { imports, componentProperties: { reports } },
    );
    await userEvent.click(cell('2024-01-01', container));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toBeInstanceOf(Date);
    expect(document.activeElement?.getAttribute('data-value')).toBe('2024-01-01');
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('year');
  });

  it('the range calendar has no minView', () => {
    expectTypeOf<CckCalendar>().toHaveProperty('minView');
    expectTypeOf<keyof CckRangeCalendar>().not.toEqualTypeOf<keyof CckCalendar>();
    expectTypeOf<'minView' extends keyof CckRangeCalendar ? true : false>().toEqualTypeOf<false>();
  });

  it.each([
    { minView: 'month', from: '2026-12-01', key: '{Enter}', picked: '2026-12-01' },
    { minView: 'month', from: '2026-12-01', key: ' ', picked: '2026-12-01' },
    { minView: 'year', from: '2026-01-01', key: '{Enter}', picked: '2026-01-01' },
    { minView: 'year', from: '2026-01-01', key: ' ', picked: '2026-01-01' },
  ])('$key on the focused $minView sets the value and keeps the view', async ({ minView, from, key, picked }) => {
    const user = userEvent.setup();
    const selected = signal<Date | null>(null);
    const { container } = await render(
      `<cck-calendar [(value)]="selected" defaultFocusedValue="2026-12-05" minView="${minView}" aria-label="Pick" />`,
      { imports, componentProperties: { selected } },
    );
    cell(from, container).focus();
    await user.keyboard(key);
    const [year, month, date] = picked.split('-').map(Number);
    expect(selected()).toEqual(new Date(year, month - 1, date));
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe(minView);
    expect(document.activeElement?.getAttribute('data-value')).toBe(from);
  });
});
