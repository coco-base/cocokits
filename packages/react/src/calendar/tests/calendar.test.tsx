// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../index';
import { Example, START, day, heading, next, prev, query, selectedDays, tabStop } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Calendar rendered contract', () => {
  it('draws the default layout from the root alone: the root and the header', () => {
    render(<Example />);
    const root = query('.cck-calendar');
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Appointment date');
    expect(root.getAttribute('data-view')).toBe('day');
    const header = query('.cck-calendar__header');
    expect(header.children).toHaveLength(3);
    expect(query('.cck-calendar__prev-trigger', header).tagName).toBe('BUTTON');
    expect(query('.cck-calendar__next-trigger', header).getAttribute('type')).toBe('button');
    const trigger = query('.cck-calendar__view-trigger', header);
    expect(query('.cck-calendar__heading', trigger).textContent).toBe('December 2026');
    expect(query('.cck-calendar__view-trigger-icon', trigger).getAttribute('aria-hidden')).toBe('true');
  });

  it('has no data-range, also when the author passes one', () => {
    const { rerender } = render(<Example />);
    expect(query('.cck-calendar').hasAttribute('data-range')).toBe(false);
    rerender(<Example {...{ 'data-range': 'x' }} />);
    expect(query('.cck-calendar').hasAttribute('data-range')).toBe(false);
  });

  it('draws the grid with its head, body, rows and cells', () => {
    render(<Example />);
    const grid = query('table');
    expect(grid.className).toBe('cck-calendar__grid');
    expect(grid.getAttribute('role')).toBe('grid');
    expect(grid.getAttribute('aria-labelledby')).toBe(query('.cck-calendar__heading').id);
    expect(grid.getAttribute('data-view')).toBe('day');
    expect(query('thead', grid).className).toBe('cck-calendar__grid-head');
    expect(grid.querySelectorAll('thead th.cck-calendar__head-cell')).toHaveLength(7);
    expect(query('th', grid).getAttribute('scope')).toBe('col');
    expect(query('tbody', grid).className).toBe('cck-calendar__grid-body');
    expect(grid.querySelectorAll('tbody tr.cck-calendar__grid-row')).toHaveLength(5);
    expect(grid.querySelectorAll('td.cck-calendar__cell[role="gridcell"]')).toHaveLength(35);
    expect(grid.querySelectorAll('td > button.cck-calendar__cell-trigger')).toHaveLength(35);
  });

  it('types what the children functions of the head, the body and the cell button get', () => {
    render(
      <Calendar.Root aria-label="Date" locale="en-US" defaultFocusedValue={START}>
        <Calendar.Grid>
          <Calendar.GridHead>
            {(weekday) => {
              // @ts-expect-error a weekday has no field `nope`
              expect(weekday.nope).toBeUndefined();
              return <Calendar.HeadCell title={weekday.label} />;
            }}
          </Calendar.GridHead>
          <Calendar.GridBody>
            {(cell) => {
              // @ts-expect-error a cell has no field `nope`
              expect(cell.nope).toBeUndefined();
              return (
                <Calendar.Cell title={cell.label}>
                  <Calendar.CellTrigger>
                    {(state) => {
                      // @ts-expect-error the state of the button has no field `nope`
                      expect(state.nope).toBeUndefined();
                      return `${state.text}!`;
                    }}
                  </Calendar.CellTrigger>
                </Calendar.Cell>
              );
            }}
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar.Root>,
    );
    expect(document.querySelectorAll('th[title="Sunday"]')).toHaveLength(1);
    expect(query('td[title="Sunday, December 6, 2026"]').textContent).toBe('6!');
  });

  it('renders the live text after the content, outside every button', () => {
    const { container } = render(<Example />);
    const live = container.querySelector('.cck-calendar__announcement');
    expect(live?.getAttribute('aria-live')).toBe('polite');
    expect(live?.getAttribute('aria-atomic')).toBe('true');
    expect(live?.textContent).toBe('December 2026');
    expect(live?.closest('button')).toBeNull();
    expect(container.querySelector('.cck-calendar')?.lastElementChild).toBe(live);
  });

  it('gives each day button its name, one tab stop and the facts as data attributes', () => {
    render(<Example />);
    const sixth = day('2026-12-06');
    expect(sixth.getAttribute('aria-label')).toBe('Sunday, December 6, 2026');
    expect(sixth.textContent).toBe('6');
    expect(tabStop()).toBe(sixth);
    expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
    expect(day('2026-12-05').hasAttribute('data-weekend')).toBe(true);
    expect(day('2026-12-07').hasAttribute('data-weekend')).toBe(false);
    const outside = document.querySelector('[data-outside-month]');
    expect(outside?.getAttribute('aria-disabled')).toBe('true');
    expect(outside?.hasAttribute('data-disabled')).toBe(true);
    expect(outside?.getAttribute('tabindex')).toBe('-1');
  });

  it('marks today only after mount', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(START);
    render(<Example />);
    expect(day('2026-12-06').hasAttribute('data-today')).toBe(true);
    expect(day('2026-12-06').getAttribute('aria-current')).toBe('date');
    expect(document.querySelectorAll('[data-today]')).toHaveLength(1);
  });

  it('selects a day by click, reports once, and ignores the selected day again', async () => {
    const onValueChange = vi.fn();
    render(<Example defaultValue={new Date(2026, 11, 3, 14, 30)} onValueChange={onValueChange} />);
    expect(selectedDays()).toEqual(['2026-12-03']);
    await userEvent.click(day('2026-12-10'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const [value, details] = onValueChange.mock.calls[0] as [Date, { reason: string; event: Event | null }];
    expect(value).toBeInstanceOf(Date);
    expect([value.getFullYear(), value.getMonth(), value.getDate(), value.getHours(), value.getMinutes()]).toEqual([
      2026, 11, 10, 14, 30,
    ]);
    expect(details.reason).toBe('select');
    expect(details.event).toBeInstanceOf(Event);
    expect(selectedDays()).toEqual(['2026-12-10']);
    expect(day('2026-12-10').closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(day('2026-12-11').closest('td')?.getAttribute('aria-selected')).toBe('false');
    await userEvent.click(day('2026-12-10'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('accepts ISO strings for the default value, the start date, min and max', () => {
    render(<Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-20" min="2026-12-02" max="2026-12-28" />);
    expect(heading()).toBe('December 2026');
    expect(tabStop()?.getAttribute('data-value')).toBe('2026-12-20');
    expect(day('2026-12-01').getAttribute('aria-disabled')).toBe('true');
    expect(day('2026-12-29').getAttribute('aria-disabled')).toBe('true');
    expect(day('2026-12-02').getAttribute('aria-disabled')).toBeNull();
  });

  it('blocks a day with the function or the day config, keeps it focusable and selects nothing', async () => {
    const onValueChange = vi.fn();
    render(
      <Example
        isDateUnavailable={(date) => date.getDate() === 8}
        dayConfig={(d) => (d.iso === '2026-12-09' ? { unavailable: true, description: 'Closed' } : undefined)}
        onValueChange={onValueChange}
      />,
    );
    for (const iso of ['2026-12-08', '2026-12-09']) {
      expect(day(iso).hasAttribute('data-unavailable')).toBe(true);
      expect(day(iso).getAttribute('aria-disabled')).toBe('true');
      await userEvent.click(day(iso));
    }
    expect(onValueChange).not.toHaveBeenCalled();
    const described = day('2026-12-09').getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(described)?.textContent).toBe('Closed');
    expect(document.getElementById(described)?.hidden).toBe(true);
    expect(day('2026-12-08').getAttribute('aria-describedby')).toBeNull();
    // The click moved the focus stop onto the day, so the user can read it.
    expect(tabStop()).toBe(day('2026-12-09'));
  });

  it('pages with the buttons and disables the one that would leave min and max', async () => {
    render(<Example min="2026-12-01" max="2027-01-31" />);
    expect(prev().getAttribute('aria-disabled')).toBe('true');
    expect(prev().hasAttribute('data-disabled')).toBe(true);
    expect(prev().hasAttribute('disabled')).toBe(false);
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
    expect(next().getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
    await userEvent.click(prev());
    expect(heading()).toBe('December 2026');
  });

  it('draws two months side by side and names each grid', () => {
    render(<Example numberOfMonths={2} />);
    const grids = screen.getAllByRole('grid');
    expect(grids.map((grid) => grid.getAttribute('aria-label'))).toEqual(['December 2026', 'January 2027']);
    expect(heading()).toBe('December 2026 – January 2027');
    expect(grids.map((grid) => grid.getAttribute('aria-labelledby'))).toEqual([null, null]);
  });

  it('opens the year view, then the month view, then the day view', async () => {
    render(<Example />);
    await userEvent.click(screen.getByRole('button', { name: 'December 2026, choose month and year' }));
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('year');
    expect(heading()).toBe('2016 – 2039');
    expect(document.querySelector('thead')).toBeNull();
    await userEvent.click(day('2030-01-01'));
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('month');
    await userEvent.click(day('2030-03-01'));
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('day');
    expect(heading()).toBe('March 2030');
  });

  it('works in StrictMode', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
  });
});
