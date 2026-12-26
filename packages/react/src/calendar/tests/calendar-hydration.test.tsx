// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar, RangeCalendar } from '../index';

const cases: readonly { name: string; ui: ReactElement }[] = [
  { name: 'a start date', ui: <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" /> },
  { name: 'a value', ui: <Calendar.Root aria-label="Date" defaultValue={new Date(2026, 11, 9)} /> },
  { name: 'two months', ui: <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" numberOfMonths={2} /> },
  {
    name: 'the year view',
    ui: <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" defaultView="year" />,
  },
  {
    name: 'a range',
    ui: <RangeCalendar.Root aria-label="Trip" defaultValue={{ start: '2026-12-08', end: '2026-12-10' }} />,
  },
  {
    name: 'a Persian calendar',
    ui: <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" locale="fa-IR" />,
  },
  { name: 'disabled', ui: <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" disabled /> },
];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Calendar hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: $name', ({ ui }) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<StrictMode>{ui}</StrictMode>);
    const before = host.innerHTML;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<StrictMode>{ui}</StrictMode>, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    expect(host.querySelector('.cck-calendar')).not.toBeNull();
    // The server marks no day as today; the client does after mount and nothing else changes.
    expect(host.innerHTML.replaceAll(' data-today=""', '').replaceAll(' aria-current="date"', '')).toBe(before);
  });

  it('marks today after mount', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 6));
    const ui = <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" />;
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(ui);
    expect(host.querySelectorAll('[data-today]')).toHaveLength(0);
    render(ui, { container: host, hydrate: true });
    expect(host.querySelectorAll('[data-today]')).toHaveLength(1);
    expect(host.querySelector('[data-today]')?.getAttribute('aria-current')).toBe('date');
  });
});
