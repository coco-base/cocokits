import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CckCalendarImports } from '../index';
import { header, heading, must } from './helpers';

const imports = [...CckCalendarImports];

const cases: readonly { readonly name: string; readonly template: string }[] = [
  { name: 'one month', template: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" [value]="date" />` },
  {
    name: 'two months',
    template: `<cck-calendar defaultFocusedValue="2026-12-05" [numberOfMonths]="2" aria-label="Date" />`,
  },
  {
    name: 'the year view',
    template: `<cck-calendar defaultFocusedValue="2026-12-05" view="year" aria-label="Date" />`,
  },
  {
    name: 'the month view',
    template: `<cck-calendar defaultFocusedValue="2026-12-05" view="month" aria-label="Date" />`,
  },
  {
    name: 'a disabled calendar',
    template: `<cck-calendar defaultFocusedValue="2026-12-05" disabled aria-label="Date" />`,
  },
  { name: 'a range with a value', template: `<cck-range-calendar [value]="trip" aria-label="Trip" />` },
  {
    name: 'a range of two months',
    template: `<cck-range-calendar defaultFocusedValue="2026-12-05" [numberOfMonths]="2" aria-label="Trip" />`,
  },
];

describe('Calendar accessibility', () => {
  it.each(cases)('has no axe violation for $name', async ({ template }) => {
    const { container } = await render(`<main>${template}</main>`, {
      imports,
      componentProperties: {
        date: new Date(2026, 11, 5),
        trip: { start: new Date(2026, 11, 5), end: new Date(2026, 11, 9) },
      },
    });
    expect((await axe(container, { rules: { region: { enabled: false } } })).violations).toEqual([]);
  });

  it('names the group by the author and the single grid by the heading', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Appointment date" />`, { imports });
    expect(screen.getByRole('group', { name: 'Appointment date' })).toBeDefined();
    const grid = screen.getByRole('grid');
    expect(grid.getAttribute('aria-labelledby')).toBe(must(document.querySelector('.cck-calendar__heading')).id);
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBe(grid);
  });

  it('names each grid by its month when several months show', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" [numberOfMonths]="2" aria-label="Date" />`, {
      imports,
    });
    expect(screen.getAllByRole('grid').map((grid) => grid.getAttribute('aria-label'))).toEqual([
      'December 2026',
      'January 2027',
    ]);
    expect(heading()).toBe('December 2026 – January 2027');
  });

  it('keeps the live text outside every button, and changes it with the heading', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`, { imports });
    const live = must(document.querySelector('[aria-live]'));
    expect(live.closest('button')).toBeNull();
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('December 2026');
    expect(document.querySelectorAll('button [aria-live]')).toHaveLength(0);
    await user.click(header('next-trigger'));
    expect(live.textContent).toBe('January 2027');
    await user.click(header('view-trigger'));
    expect(live.textContent).toBe('2016 – 2039');
    expect(live.textContent).toBe(heading());
  });

  it('names a month button by its shown month and the year', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" view="month" aria-label="Date" />`, { imports });
    expect(screen.getByRole('button', { name: 'Dec 2026' }).textContent.trim()).toBe('Dec');
  });

  it('names the view trigger by the period and keeps the visible text in the name', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`, { imports });
    expect(header('view-trigger').getAttribute('aria-label')).toBe('December 2026, choose month and year');
  });
});
