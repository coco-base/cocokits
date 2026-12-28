// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { providing } from '../../internal/tests/config-levels';
import { mountView } from '../../internal/tests/mount-helpers';
import { provideConfig } from '@cocokits/vue-core';
import { CalendarNext, CalendarPrev, CalendarViewTrigger, provideCalendarConfig, type CalendarConfig } from '../index';
import { day, example, query } from './fixtures';

afterEach(cleanup);

/** The levels a calendar reads a key from, from the outside in. `instance` holds root props. */
interface Levels {
  readonly app?: CalendarConfig;
  readonly outer?: CalendarConfig;
  readonly nearest?: CalendarConfig;
  readonly instance?: Record<string, unknown>;
}

/** Mounts a calendar below the levels. */
function mountLevels(levels: Levels, appLocale?: string): void {
  mountView(() =>
    providing(
      () => {
        provideConfig({ ...(appLocale === undefined ? {} : { locale: appLocale }), calendar: levels.app });
      },
      () =>
        providing(
          () => {
            provideCalendarConfig({ ...levels.outer });
          },
          () =>
            providing(
              () => {
                provideCalendarConfig({ ...levels.nearest });
              },
              () => example(levels.instance),
            ),
        ),
    ),
  );
}

const firstWeekday = (): string => query('th').getAttribute('abbr') ?? '';
const rows = (): number => document.querySelectorAll('tbody tr').length;
const prevName = (): string => query('.cck-calendar__prev-trigger').getAttribute('aria-label') ?? '';

describe('Calendar config levels', () => {
  it.each<{ name: string; levels: Levels; expected: string }>([
    { name: 'the locale', levels: {}, expected: 'Sunday' },
    { name: 'the app-wide key', levels: { app: { firstDayOfWeek: 6 } }, expected: 'Saturday' },
    {
      name: 'the outer provider',
      levels: { app: { firstDayOfWeek: 6 }, outer: { firstDayOfWeek: 2 } },
      expected: 'Tuesday',
    },
    {
      name: 'the nearest provider',
      levels: { app: { firstDayOfWeek: 6 }, outer: { firstDayOfWeek: 2 }, nearest: { firstDayOfWeek: 3 } },
      expected: 'Wednesday',
    },
    {
      name: 'the instance',
      levels: { nearest: { firstDayOfWeek: 3 }, instance: { firstDayOfWeek: 1 } },
      expected: 'Monday',
    },
  ])('week start comes from $name', ({ levels, expected }) => {
    mountLevels(levels);
    expect(firstWeekday()).toBe(expected);
  });

  it.each<{ name: string; levels: Levels; text: string; count: number }>([
    { name: 'the defaults', levels: {}, text: 'S', count: 5 },
    {
      name: 'the app-wide key',
      levels: { app: { weekdayFormat: 'short', fixedWeeks: true } },
      text: 'Sun',
      count: 6,
    },
    {
      name: 'the nearest provider',
      levels: { nearest: { fixedWeeks: false }, app: { fixedWeeks: true } },
      text: 'S',
      count: 5,
    },
    {
      name: 'the instance',
      levels: { app: { weekdayFormat: 'short' }, instance: { weekdayFormat: 'narrow' } },
      text: 'S',
      count: 5,
    },
  ])('weekday format and fixed weeks come from $name', ({ levels, text, count }) => {
    mountLevels(levels);
    expect(query('th').textContent).toBe(text);
    expect(rows()).toBe(count);
  });

  it('merges the labels one text at a time', () => {
    mountLevels({
      app: { labels: { previousMonth: 'App', nextMonth: 'App next' } },
      nearest: { labels: { previousMonth: 'Nearest' } },
      instance: { labels: { chooseMonthAndYear: (period: string) => `Pick from ${period}` } },
    });
    expect(prevName()).toBe('Nearest');
    expect(query('.cck-calendar__next-trigger').getAttribute('aria-label')).toBe('App next');
    expect(screen.getByRole('button', { name: 'Pick from December 2026' })).toBeTruthy();
  });

  it('replaces the day config as a whole', () => {
    mountLevels({
      app: { dayConfig: () => ({ unavailable: true }) },
      nearest: { dayConfig: (d) => (d.iso === '2026-12-09' ? { unavailable: true } : undefined) },
    });
    expect(day('2026-12-08').hasAttribute('data-unavailable')).toBe(false);
    expect(day('2026-12-09').hasAttribute('data-unavailable')).toBe(true);
  });

  it('reads the locale from the instance, then the app-wide provider, then en-US', () => {
    mountLevels({});
    expect(query('.cck-calendar__heading').textContent).toBe('December 2026');
    cleanup();
    mountLevels({}, 'de-DE');
    expect(query('.cck-calendar__heading').textContent).toBe('Dezember 2026');
    expect(firstWeekday()).toBe('Montag');
    cleanup();
    mountLevels({ instance: { locale: 'en-US' } }, 'de-DE');
    expect(query('.cck-calendar__heading').textContent).toBe('December 2026');
  });

  it('shows the Persian calendar for fa-IR: digits, the month name and a Saturday week start', () => {
    mountView(() => example({ locale: 'fa-IR' }));
    expect(query('.cck-calendar__heading').textContent).toMatch(/آذر/);
    expect(query('.cck-calendar__heading').textContent).toMatch(/۱۴۰۵/);
    expect(firstWeekday()).toBe('شنبه');
    expect(day('2026-12-06').textContent).toBe('۱۵');
  });

  it('lets the own aria-label of a header button win over labels, and takes labels again without it', async () => {
    const own = ref<string | undefined>('own');
    mountView(() =>
      example({ labels: { previousMonth: 'Config' } }, () =>
        [CalendarPrev, CalendarNext, CalendarViewTrigger].map((part) => h(part, { 'aria-label': own.value })),
      ),
    );
    const names = (): (string | null)[] =>
      [...document.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'));
    expect(names()).toEqual(['own', 'own', 'own']);
    own.value = 'changed';
    await nextTick();
    expect(names()).toEqual(['changed', 'changed', 'changed']);
    own.value = undefined;
    await nextTick();
    expect(names()).toEqual(['Config', 'Next month', 'December 2026, choose month and year']);
  });
});
