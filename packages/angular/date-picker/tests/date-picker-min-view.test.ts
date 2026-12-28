import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports } from '@cocokits/angular/calendar';
import { CckDatePickerImports } from '../index';
import { content, hiddenInputs, must, segment, shown, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports, ...CckCalendarImports];

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker minView', () => {
  it('shows year and month segments with month, and the year alone with year', async () => {
    await render(`<cck-date-picker aria-label="Expiry" locale="en-US" minView="month" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 20, 9, 30) },
    });
    expect(shown()).toEqual(['12', '2026']);
    expect(document.querySelector('cck-date-picker')?.hasAttribute('minview')).toBe(false);
  });

  it('shows the year alone with year', async () => {
    await render(`<cck-date-picker aria-label="Graduation" locale="en-US" minView="year" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 20) },
    });
    expect(shown()).toEqual(['2026']);
  });

  it('a typed month reports the first day and keeps the time of the old value', async () => {
    const value = signal<Date | null>(new Date(2026, 10, 20, 9, 30));
    await render(`<cck-date-picker aria-label="Expiry" locale="en-US" minView="month" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(value()).toEqual(new Date(2026, 11, 1, 9, 30));
    expect(hiddenInputs()).toHaveLength(0);
  });

  it('a typed month starting before min reports min', async () => {
    const value = signal<Date | null>(new Date(2026, 10, 20, 9, 30));
    await render(
      `<cck-date-picker aria-label="Expiry" locale="en-US" minView="month" min="2026-12-15" [(value)]="value" />`,
      { imports, componentProperties: { value } },
    );
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(value()?.getFullYear()).toBe(2026);
    expect(value()?.getMonth()).toBe(11);
    expect(value()?.getDate()).toBe(15);
  });

  it('opens the calendar in the month view, and a month pick sets the value and closes', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(new Date(2026, 5, 20, 13, 45));
    await render(`<cck-date-picker aria-label="Expiry" locale="en-US" minView="month" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    await user.click(trigger());
    expect(must(document.querySelector('.cck-calendar')).getAttribute('data-view')).toBe('month');
    await user.click(must(document.querySelector('.cck-calendar__cell-trigger[data-value="2026-12-01"]')));
    expect(value()).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(shown()).toEqual(['12', '2026']);
    expect(content()).toBeNull();
  });

  it('never opens finer than minView, even with defaultView day', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Graduation" minView="year" defaultView="day" />`, { imports });
    await user.click(trigger());
    expect(must(document.querySelector('.cck-calendar')).getAttribute('data-view')).toBe('year');
  });

  it('keeps the day view by default', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" />`, { imports });
    await user.click(trigger());
    expect(must(document.querySelector('.cck-calendar')).getAttribute('data-view')).toBe('day');
  });
});
