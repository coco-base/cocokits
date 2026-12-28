import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type CckCalendarDay, type DateRange } from '../index';
import { cell } from './helpers';

const imports = [...CckCalendarImports];
const isSeventh = (date: Date): boolean => date.getDate() === 7;

describe('Calendar isDateUnavailable', () => {
  it('a day for which it returns true has data-unavailable, cannot be picked and keeps its focus stop', async () => {
    const user = userEvent.setup();
    const picks: Date[] = [];
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [isDateUnavailable]="isSeventh" (valueChange)="picks.push($event)" />`,
      { imports, componentProperties: { picks, isSeventh } },
    );
    expect(cell('2026-12-07').hasAttribute('data-unavailable')).toBe(true);
    expect(cell('2026-12-08').hasAttribute('data-unavailable')).toBe(false);
    cell('2026-12-05').focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-07'));
    expect(cell('2026-12-07').getAttribute('tabindex')).toBe('0');
    await user.keyboard('{Enter}');
    await user.click(cell('2026-12-07'));
    expect(picks).toEqual([]);
  });

  it('without the function no day is blocked', async () => {
    const { container } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" />`, { imports });
    expect(container.querySelectorAll('[data-unavailable]')).toHaveLength(0);
  });

  it.each([
    { name: 'a range cannot go over a blocked day', attribute: '', count: 0 },
    {
      name: 'a range can go over a blocked day with allowNonContiguousRanges',
      attribute: 'allowNonContiguousRanges',
      count: 1,
    },
  ])('$name', async ({ attribute, count }) => {
    const user = userEvent.setup();
    const ranges: DateRange[] = [];
    await render(
      `<cck-range-calendar defaultFocusedValue="2026-12-05" ${attribute} [isDateUnavailable]="isSeventh" (valueChange)="ranges.push($event)" />`,
      { imports, componentProperties: { ranges, isSeventh } },
    );
    await user.click(cell('2026-12-05'));
    await user.click(cell('2026-12-09'));
    expect(ranges).toHaveLength(count);
  });

  it('the day config unavailable and the function add up', async () => {
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [isDateUnavailable]="isSeventh" [dayConfig]="config" />`,
      {
        imports,
        componentProperties: {
          isSeventh,
          config: (day: CckCalendarDay) => (day.iso === '2026-12-08' ? { unavailable: true } : undefined),
        },
      },
    );
    const blocked = [...document.querySelectorAll('[data-unavailable]:not([data-outside-month])')];
    expect(blocked.map((button) => button.getAttribute('data-value'))).toEqual(['2026-12-07', '2026-12-08']);
  });
});
