// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Calendar, CalendarConfigProvider, type CalendarConfig, type CalendarRootProps } from '../index';
import { Example, day, query } from './fixtures';

afterEach(cleanup);

/** The levels a calendar reads a key from, from the outside in. `instance` holds root props. */
interface Levels {
  readonly app?: CalendarConfig;
  readonly outer?: CalendarConfig;
  readonly nearest?: CalendarConfig;
  readonly instance?: CalendarRootProps;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider calendar={levels.app}>
      <CalendarConfigProvider {...levels.outer}>
        <CalendarConfigProvider {...levels.nearest}>
          <Example {...levels.instance} />
        </CalendarConfigProvider>
      </CalendarConfigProvider>
    </ConfigProvider>
  );
}

const firstWeekday = (): string => query('th').getAttribute('abbr') ?? '';
const rows = (): number => document.querySelectorAll('tbody tr').length;
const prevName = (): string => query('.cck-calendar__prev-trigger').getAttribute('aria-label') ?? '';

describe('Calendar config levels', () => {
  it('week start: the instance wins, then the nearest provider, the outer one, the app, then the locale', () => {
    const { rerender } = render(<Tree levels={{}} />);
    expect(firstWeekday()).toBe('Sunday');
    rerender(<Tree levels={{ app: { firstDayOfWeek: 6 } }} />);
    expect(firstWeekday()).toBe('Saturday');
    rerender(<Tree levels={{ app: { firstDayOfWeek: 6 }, outer: { firstDayOfWeek: 2 } }} />);
    expect(firstWeekday()).toBe('Tuesday');
    rerender(
      <Tree levels={{ app: { firstDayOfWeek: 6 }, outer: { firstDayOfWeek: 2 }, nearest: { firstDayOfWeek: 3 } }} />,
    );
    expect(firstWeekday()).toBe('Wednesday');
    rerender(<Tree levels={{ nearest: { firstDayOfWeek: 3 }, instance: { firstDayOfWeek: 1 } }} />);
    expect(firstWeekday()).toBe('Monday');
  });

  it('weekday format and fixed weeks come from each level', () => {
    const { rerender } = render(<Tree levels={{}} />);
    expect(query('th').textContent).toBe('S');
    expect(rows()).toBe(5);
    rerender(<Tree levels={{ app: { weekdayFormat: 'short', fixedWeeks: true } }} />);
    expect(query('th').textContent).toBe('Sun');
    expect(rows()).toBe(6);
    rerender(<Tree levels={{ nearest: { fixedWeeks: false }, app: { fixedWeeks: true } }} />);
    expect(rows()).toBe(5);
    rerender(<Tree levels={{ app: { weekdayFormat: 'short' }, instance: { weekdayFormat: 'narrow' } }} />);
    expect(query('th').textContent).toBe('S');
  });

  it('merges the labels one text at a time', () => {
    const { rerender } = render(<Tree levels={{}} />);
    expect(prevName()).toBe('Previous month');
    rerender(<Tree levels={{ app: { labels: { previousMonth: 'App', nextMonth: 'App next' } } }} />);
    expect(prevName()).toBe('App');
    rerender(
      <Tree
        levels={{
          app: { labels: { previousMonth: 'App', nextMonth: 'App next' } },
          nearest: { labels: { previousMonth: 'Nearest' } },
        }}
      />,
    );
    expect(prevName()).toBe('Nearest');
    expect(query('.cck-calendar__next-trigger').getAttribute('aria-label')).toBe('App next');
    rerender(
      <Tree
        levels={{ nearest: { labels: { previousMonth: 'Nearest' } }, instance: { labels: { previousMonth: 'Own' } } }}
      />,
    );
    expect(prevName()).toBe('Own');
  });

  it('replaces the day config as a whole', () => {
    const app = { dayConfig: () => ({ unavailable: true }) };
    const nearest = { dayConfig: (d: { iso: string }) => (d.iso === '2026-12-09' ? { unavailable: true } : undefined) };
    const { rerender } = render(<Tree levels={{ app }} />);
    expect(day('2026-12-08').hasAttribute('data-unavailable')).toBe(true);
    rerender(<Tree levels={{ app, nearest }} />);
    expect(day('2026-12-08').hasAttribute('data-unavailable')).toBe(false);
    expect(day('2026-12-09').hasAttribute('data-unavailable')).toBe(true);
  });

  it('reads the locale from the instance, then the app-wide provider, then en-US', () => {
    const { rerender } = render(<Example />);
    expect(screen.getByRole('button', { name: /December 2026/ })).toBeTruthy();
    rerender(
      <ConfigProvider locale="de-DE">
        <Example />
      </ConfigProvider>,
    );
    expect(query('.cck-calendar__heading').textContent).toBe('Dezember 2026');
    expect(firstWeekday()).toBe('Montag');
    rerender(
      <ConfigProvider locale="de-DE">
        <Example locale="en-US" />
      </ConfigProvider>,
    );
    expect(query('.cck-calendar__heading').textContent).toBe('December 2026');
  });

  it('shows the Persian calendar for fa-IR: digits, the month name and a Saturday week start', () => {
    render(<Example locale="fa-IR" />);
    expect(query('.cck-calendar__heading').textContent).toMatch(/آذر/);
    expect(query('.cck-calendar__heading').textContent).toMatch(/۱۴۰۵/);
    expect(firstWeekday()).toBe('شنبه');
    expect(day('2026-12-06').textContent).toBe('۱۵');
  });

  it('lets the own aria-label of a header button win over labels, and takes labels again without it', () => {
    const names = (own: string | undefined): (string | null)[] => {
      view.rerender(
        <Calendar.Root aria-label="Date" defaultFocusedValue="2026-12-06" labels={{ previousMonth: 'Config' }}>
          <Calendar.PrevTrigger aria-label={own} />
          <Calendar.NextTrigger aria-label={own} />
          <Calendar.ViewTrigger aria-label={own} />
        </Calendar.Root>,
      );
      return [...document.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'));
    };
    const view = render(<Example />);
    expect(names('own')).toEqual(['own', 'own', 'own']);
    expect(names('changed')).toEqual(['changed', 'changed', 'changed']);
    expect(names(undefined)).toEqual(['Config', 'Next month', 'December 2026, choose month and year']);
  });
});
