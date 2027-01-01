import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type CalendarChangeReason, type DateRange } from '../index';
import { cell, header } from './helpers';

const imports = [...CckCalendarImports];
type DayDetails = ReasonValueChangeEvent<Date, CalendarChangeReason>;
type RangeDetails = ReasonValueChangeEvent<DateRange, CalendarChangeReason>;

describe('Calendar valueChangeDetails', () => {
  it('a click on a day reports the value, the reason and the click event', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(null);
    const reports: DayDetails[] = [];
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [(value)]="value" (valueChangeDetails)="reports.push($event)" />`,
      { imports, componentProperties: { value, reports } },
    );
    await user.click(cell('2026-12-08'));
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ value: new Date(2026, 11, 8), reason: 'select' });
    expect(reports[0].event?.type).toBe('click');
    expect(reports[0].value).not.toBe(value());
  });

  it('Enter on the focused day reports the event behind it', async () => {
    const user = userEvent.setup();
    const reports: DayDetails[] = [];
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" (valueChangeDetails)="reports.push($event)" />`, {
      imports,
      componentProperties: { reports },
    });
    cell('2026-12-05').focus();
    await user.keyboard('{Enter}');
    expect(reports).toHaveLength(1);
    expect(reports[0].event?.type).toBe('click');
  });

  it('the first press of a range reports nothing, the second reports the range', async () => {
    const user = userEvent.setup();
    const value = signal<DateRange | null>(null);
    const reports: RangeDetails[] = [];
    await render(
      `<cck-range-calendar defaultFocusedValue="2026-12-05" [(value)]="value" (valueChangeDetails)="reports.push($event)" />`,
      { imports, componentProperties: { value, reports } },
    );
    await user.click(cell('2026-12-08'));
    expect(reports).toHaveLength(0);
    await user.click(cell('2026-12-10'));
    expect(reports).toHaveLength(1);
    expect(reports[0].value).toEqual({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) });
    expect(reports[0].reason).toBe('select');
    expect(reports[0].event?.type).toBe('click');
    expect(reports[0].value.start).not.toBe(value()?.start);
  });

  it('writing the value reports nothing', async () => {
    const value = signal<Date | null>(null);
    const reports: DayDetails[] = [];
    const { fixture } = await render(`<cck-calendar [value]="value()" (valueChangeDetails)="reports.push($event)" />`, {
      imports,
      componentProperties: { value, reports },
    });
    value.set(new Date(2026, 11, 8));
    await fixture.whenStable();
    expect(cell('2026-12-08').hasAttribute('data-selected')).toBe(true);
    expect(reports).toEqual([]);
  });

  it('paging, moving the focus and changing the view report nothing', async () => {
    const user = userEvent.setup();
    const reports: DayDetails[] = [];
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" (valueChangeDetails)="reports.push($event)" />`, {
      imports,
      componentProperties: { reports },
    });
    await user.click(header('next-trigger'));
    cell('2027-01-05').focus();
    await user.keyboard('{ArrowRight}');
    await user.click(header('view-trigger'));
    expect(reports).toEqual([]);
  });
});
