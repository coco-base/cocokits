import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CCK_CALENDAR_CONFIG, CckCalendarImports, provideCckCalendarConfig, type CckCalendarConfig } from '../index';
import { cell, header, heading } from './helpers';

const imports = [...CckCalendarImports];
const START = 'defaultFocusedValue="2026-12-05"';

/** What each key shows on the page: the abbr of the first column, the next button's name, the narrow or short text, the row count. */
const firstColumn = (): string | null => document.querySelector('thead th')?.getAttribute('abbr') ?? null;
const headText = (): string | null => document.querySelector('thead th')?.textContent ?? null;
const rows = (): number => document.querySelectorAll('tbody tr').length;
const unavailable = (iso: string): boolean => cell(iso).hasAttribute('data-unavailable');

const monday: CckCalendarConfig = { firstDayOfWeek: 1 };
const saturday: CckCalendarConfig = { firstDayOfWeek: 6 };

describe('Calendar config by level', () => {
  const levels: readonly {
    readonly name: string;
    readonly providers: (config: CckCalendarConfig) => unknown[];
  }[] = [
    { name: 'per-component provider', providers: (config) => [provideCckCalendarConfig(config)] },
    { name: 'app-wide key', providers: (config) => [provideCckConfig({ calendar: config })] },
    { name: 'raw token value', providers: (config) => [{ provide: CCK_CALENDAR_CONFIG, useValue: config }] },
  ];

  describe.each(levels)('$name', ({ providers }) => {
    const run = (config: CckCalendarConfig, attributes = ''): Promise<unknown> =>
      render(`<cck-calendar ${START} ${attributes} />`, { imports, providers: providers(config) as never[] });

    it('sets firstDayOfWeek', async () => {
      await run(monday);
      expect(firstColumn()).toBe('Monday');
    });

    it('sets weekdayFormat', async () => {
      await run({ weekdayFormat: 'short' });
      expect(headText()).toBe('Sun');
    });

    it('sets fixedWeeks', async () => {
      await run({ fixedWeeks: true });
      expect(rows()).toBe(6);
    });

    it('sets one label and keeps the others', async () => {
      await run({ labels: { nextMonth: 'Later' } });
      expect(header('next-trigger').getAttribute('aria-label')).toBe('Later');
      expect(header('prev-trigger').getAttribute('aria-label')).toBe('Previous month');
    });

    it('sets dayConfig', async () => {
      await run({ dayConfig: (day) => (day.iso === '2026-12-07' ? { unavailable: true } : undefined) });
      expect(unavailable('2026-12-07')).toBe(true);
      expect(unavailable('2026-12-08')).toBe(false);
    });

    it('lets the instance win', async () => {
      await run(monday, 'firstDayOfWeek="6"');
      expect(firstColumn()).toBe('Saturday');
    });
  });

  it('lets the nearest provider win over the app-wide key', async () => {
    await render(`<cck-calendar ${START} />`, {
      imports,
      providers: [provideCckConfig({ calendar: monday }), provideCckCalendarConfig(saturday)],
    });
    expect(firstColumn()).toBe('Saturday');
  });

  it('lets the written aria-label of a header button win over labels', async () => {
    const own = 'aria-label="own"';
    await render(
      `<cck-calendar ${START} [labels]="{ previousMonth: 'Config' }">
        <ng-template cckCalendarHeader>
          <button cckCalendarPrevTrigger ${own}></button>
          <button cckCalendarNextTrigger ${own}></button>
          <button cckCalendarViewTrigger ${own}></button>
        </ng-template>
      </cck-calendar>`,
      { imports },
    );
    const names = [header('prev-trigger'), header('next-trigger'), header('view-trigger')].map((button) =>
      button.getAttribute('aria-label'),
    );
    expect(names).toEqual(['own', 'own', 'own']);
  });

  it('merges the labels of the levels one text at a time', async () => {
    await render(`<cck-calendar ${START} [labels]="{ previousMonth: 'Back' }" />`, {
      imports,
      providers: [
        provideCckConfig({ calendar: { labels: { previousMonth: 'App back', nextMonth: 'App next' } } }),
        provideCckCalendarConfig({ labels: { nextMonth: 'Provider next', nextYear: 'Provider year' } }),
      ],
    });
    expect(header('prev-trigger').getAttribute('aria-label')).toBe('Back');
    expect(header('next-trigger').getAttribute('aria-label')).toBe('Provider next');
  });

  it('replaces dayConfig as a whole', async () => {
    await render(`<cck-calendar ${START} />`, {
      imports,
      providers: [
        provideCckConfig({
          calendar: { dayConfig: (day) => (day.iso === '2026-12-07' ? { unavailable: true } : undefined) },
        }),
        provideCckCalendarConfig({
          dayConfig: (day) => (day.iso === '2026-12-08' ? { unavailable: true } : undefined),
        }),
      ],
    });
    expect(unavailable('2026-12-07')).toBe(false);
    expect(unavailable('2026-12-08')).toBe(true);
  });
});

describe('Calendar locale by level', () => {
  it('uses the instance locale over the app-wide one', async () => {
    await render(`<cck-calendar ${START} locale="de-DE" />`, {
      imports,
      providers: [provideCckConfig({ locale: 'fa-IR' })],
    });
    expect(heading()).toBe('Dezember 2026');
    expect(firstColumn()).toBe('Montag');
  });

  it('uses the app-wide locale over the framework default', async () => {
    await render(`<cck-calendar ${START} />`, { imports, providers: [provideCckConfig({ locale: 'de-DE' })] });
    expect(heading()).toBe('Dezember 2026');
  });

  it('uses the framework default without any locale', async () => {
    await render(`<cck-calendar ${START} />`, { imports });
    expect(heading()).toBe('December 2026');
    expect(firstColumn()).toBe('Sunday');
  });

  it('shows the Persian calendar with its digits, a Saturday start and a Friday weekend for fa-IR', async () => {
    await render(`<cck-calendar ${START} locale="fa-IR" />`, { imports });
    expect(firstColumn()).toBe('شنبه');
    expect(heading()).toContain('آذر');
    expect(cell('2026-12-05').textContent).toBe('۱۴');
    expect(cell('2026-12-04').hasAttribute('data-weekend')).toBe(true);
    expect(document.querySelectorAll('thead th[data-weekend]')).toHaveLength(1);
  });
});
