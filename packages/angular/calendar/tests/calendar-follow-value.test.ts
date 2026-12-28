import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports, type DateRange } from '../index';
import { cell, header, heading, must } from './helpers';

const imports = [...CckCalendarImports];
const tabStop = (): string | null =>
  must(document.querySelector('.cck-calendar__cell-trigger[tabindex="0"]')).getAttribute('data-value');

/** Renders a calendar with a value the test writes later, and collects the focused dates it reports. */
async function setup(options: { value?: Date | null; attributes?: string } = {}) {
  const value = signal<Date | null>(options.value ?? null);
  const reports: Date[] = [];
  const { fixture } = await render(
    `<cck-calendar [(value)]="value" (focusedValueChange)="reports.push($event)" ${options.attributes ?? ''} />`,
    { imports, componentProperties: { value, reports } },
  );
  const write = async (next: Date | null): Promise<void> => {
    value.set(next);
    await fixture.whenStable();
  };
  return { reports, write };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('Calendar focused date that follows the value', () => {
  it('a value written after mount shows its month, and its day has the tab stop', async () => {
    const { write } = await setup();
    expect(tabStop()).toBe('2026-12-09');
    await write(new Date(2027, 2, 9));
    expect(heading()).toBe('March 2027');
    expect(tabStop()).toBe('2027-03-09');
  });

  it('a range written after mount shows the month of its start', async () => {
    const value = signal<DateRange | null>(null);
    const { fixture } = await render(`<cck-range-calendar [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    value.set({ start: new Date(2027, 2, 9), end: new Date(2027, 3, 2) });
    await fixture.whenStable();
    expect(heading()).toBe('March 2027');
    expect(tabStop()).toBe('2027-03-09');
  });

  it('after ArrowRight, a new value does not move the calendar', async () => {
    const user = userEvent.setup();
    const { write } = await setup();
    cell('2026-12-09').focus();
    await user.keyboard('{ArrowRight}');
    await write(new Date(2027, 2, 9));
    expect(heading()).toBe('December 2026');
    expect(tabStop()).toBe('2026-12-10');
  });

  it('after a page button, a new value does not move it', async () => {
    const user = userEvent.setup();
    const { write } = await setup();
    await user.click(header('next-trigger'));
    await write(new Date(2027, 2, 9));
    expect(heading()).toBe('January 2027');
  });

  it('a pick of the already focused day does not count as a move', async () => {
    const user = userEvent.setup();
    const { write } = await setup();
    await user.click(cell('2026-12-09'));
    expect(cell('2026-12-09').hasAttribute('data-selected')).toBe(true);
    await write(new Date(2027, 2, 9));
    expect(tabStop()).toBe('2027-03-09');
  });

  it('following reports no focused date', async () => {
    const { reports, write } = await setup();
    await write(new Date(2027, 2, 9));
    await write(null);
    expect(reports).toEqual([]);
  });

  it.each([
    { name: 'defaultFocusedValue', attributes: 'defaultFocusedValue="2026-06-04"', stop: '2026-06-04' },
    { name: 'today', attributes: '', stop: '2026-12-09' },
  ])('the value cleared to null before a move goes back to $name', async ({ attributes, stop }) => {
    const { write } = await setup({ value: new Date(2027, 2, 9), attributes });
    expect(tabStop()).toBe('2027-03-09');
    await write(null);
    expect(tabStop()).toBe(stop);
  });

  it('a bound focusedValue is not moved by a value', async () => {
    const value = signal<Date | null>(null);
    const { fixture } = await render(`<cck-calendar [value]="value()" [focusedValue]="focused" />`, {
      imports,
      componentProperties: { value, focused: new Date(2026, 5, 4) },
    });
    value.set(new Date(2027, 2, 9));
    await fixture.whenStable();
    expect(heading()).toBe('June 2026');
    expect(tabStop()).toBe('2026-06-04');
  });
});
