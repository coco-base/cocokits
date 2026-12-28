import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports, type CckCalendarView } from '../index';
import { cell, header, heading, must } from './helpers';

const imports = [...CckCalendarImports];
const viewShown = (): string | null => must(document.querySelector('.cck-calendar')).getAttribute('data-view');
const tabStop = (): string | null =>
  must(document.querySelector('.cck-calendar__cell-trigger[tabindex="0"]')).getAttribute('data-value');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('Calendar defaultFocusedValue and focusedValue', () => {
  it('opens on the month of defaultFocusedValue when there is no value', async () => {
    await render(`<cck-calendar [defaultFocusedValue]="start" />`, {
      imports,
      componentProperties: { start: new Date(2027, 2, 9) },
    });
    expect(heading()).toBe('March 2027');
    expect(tabStop()).toBe('2027-03-09');
  });

  it('the value wins over defaultFocusedValue', async () => {
    await render(`<cck-calendar [defaultFocusedValue]="start" [value]="value" />`, {
      imports,
      componentProperties: { start: new Date(2027, 2, 9), value: new Date(2026, 5, 4) },
    });
    expect(heading()).toBe('June 2026');
    expect(tabStop()).toBe('2026-06-04');
  });

  it('a bound focusedValue moves the calendar and reports nothing', async () => {
    const focused = signal<Date | undefined>(undefined);
    const reports: unknown[] = [];
    const { fixture } = await render(
      `<cck-calendar defaultFocusedValue="2027-03-09" [focusedValue]="focused()" (focusedValueChange)="reports.push($event)" />`,
      { imports, componentProperties: { focused, reports } },
    );
    focused.set(new Date(2027, 0, 10));
    await fixture.whenStable();
    expect(heading()).toBe('January 2027');
    expect(tabStop()).toBe('2027-01-10');
    expect(reports).toEqual([]);
  });

  it('focusedValue set back to undefined shows the default again', async () => {
    const focused = signal<Date | undefined>(new Date(2027, 0, 10));
    const { fixture } = await render(`<cck-calendar defaultFocusedValue="2027-03-09" [(focusedValue)]="focused" />`, {
      imports,
      componentProperties: { focused },
    });
    expect(tabStop()).toBe('2027-01-10');
    focused.set(undefined);
    await fixture.whenStable();
    expect(tabStop()).toBe('2027-03-09');
  });

  it('an ISO string works for defaultFocusedValue', async () => {
    await render(`<cck-calendar defaultFocusedValue="2027-03-09" />`, { imports });
    expect(tabStop()).toBe('2027-03-09');
  });
});

describe('Calendar defaultView and view', () => {
  it('defaultView="year" shows the years and the user can go down to the days', async () => {
    const user = userEvent.setup();
    const views: unknown[] = [];
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" defaultView="year" (viewChange)="views.push($event)" />`,
      { imports, componentProperties: { views } },
    );
    expect(viewShown()).toBe('year');
    await user.click(cell('2027-01-01'));
    expect(viewShown()).toBe('month');
    await user.click(cell('2027-03-01'));
    expect(viewShown()).toBe('day');
    expect(heading()).toBe('March 2027');
    expect(views).toEqual(['month', 'day']);
  });

  it('a bound view wins over defaultView', async () => {
    await render(`<cck-calendar defaultView="year" [view]="view" />`, {
      imports,
      componentProperties: { view: 'month' satisfies CckCalendarView },
    });
    expect(viewShown()).toBe('month');
  });

  it('[(view)] with a signal that starts undefined shows defaultView, takes the view of the user and goes back', async () => {
    const user = userEvent.setup();
    const view = signal<CckCalendarView | undefined>(undefined);
    const { fixture } = await render(`<cck-calendar defaultView="month" [(view)]="view" />`, {
      imports,
      componentProperties: { view },
    });
    expect(viewShown()).toBe('month');
    expect(view()).toBeUndefined();
    await user.click(header('view-trigger'));
    expect(view()).toBe('day');
    view.set(undefined);
    await fixture.whenStable();
    expect(viewShown()).toBe('month');
  });

  it('a one-way view moves the calendar and reports nothing', async () => {
    const view = signal<CckCalendarView>('day');
    const reports: unknown[] = [];
    const { fixture } = await render(`<cck-calendar [view]="view()" (viewChange)="reports.push($event)" />`, {
      imports,
      componentProperties: { view, reports },
    });
    view.set('year');
    await fixture.whenStable();
    expect(viewShown()).toBe('year');
    expect(reports).toEqual([]);
  });

  it('without a binding the calendar starts with the days and keeps its own view', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar />`, { imports });
    expect(viewShown()).toBe('day');
    await user.click(header('view-trigger'));
    expect(viewShown()).toBe('year');
  });
});
