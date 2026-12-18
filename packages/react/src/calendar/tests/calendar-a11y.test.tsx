// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { calendarMeta } from '@cocokits/machines/calendar';
import { Example, RangeExample, next, query } from './fixtures';

afterEach(cleanup);

describe('Calendar accessibility (axe)', () => {
  it('has no violations for one month, two months, the month and year views and a value', async () => {
    const { container, rerender } = render(<Example defaultValue={new Date(2026, 11, 9)} />);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Example numberOfMonths={2} />);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Example defaultView="month" />);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Example defaultView="year" />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no violations for a range, a disabled calendar and a read-only one', async () => {
    const { container, rerender } = render(<RangeExample numberOfMonths={2} />);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Example disabled value={new Date(2026, 11, 9)} />);
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Example readOnly />);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('names the group and the grid by the heading, and the buttons by their label', () => {
    render(<Example />);
    expect(screen.getByRole('group', { name: 'Appointment date' })).toBeTruthy();
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'December 2026, choose month and year' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sunday, December 6, 2026' })).toBeTruthy();
  });

  it('names a month button by its shown month and the year', () => {
    render(<Example defaultView="month" />);
    expect(screen.getByRole('button', { name: 'Dec 2026' })).toBeTruthy();
  });

  it('keeps the live text outside every button and changes it with the heading', async () => {
    render(<Example />);
    const live = query('[aria-live]');
    for (let node: HTMLElement | null = live; node !== null; node = node.parentElement) {
      expect(node.tagName).not.toBe('BUTTON');
    }
    expect(query('.cck-calendar__view-trigger').contains(live)).toBe(false);
    expect(live.textContent).toBe('December 2026');
    await userEvent.click(next());
    expect(live.textContent).toBe('January 2027');
  });

  it('follows the APG date picker grid and says so in the meta', () => {
    render(<Example />);
    expect(calendarMeta.roles).toMatchObject({ root: 'group', grid: 'grid', cell: 'gridcell' });
    expect(calendarMeta.apg).toContain('/patterns/dialog-modal/examples/datepicker-dialog/');
  });
});
