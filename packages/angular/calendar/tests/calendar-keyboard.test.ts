import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendar, CckCalendarImports, type CckCalendarView } from '../index';
import { cell, header, heading, must } from './helpers';

const imports = [...CckCalendarImports];

/** The `data-value` of the focused element, or the class of a focused button that is no cell. */
const focused = (): string => {
  const active = document.activeElement as HTMLElement | null;
  return active?.getAttribute('data-value') ?? active?.className ?? 'none';
};

describe('Calendar keyboard, day view', () => {
  const rows: readonly { key: string; from: string; to: string; heading?: string }[] = [
    { key: '{ArrowRight}', from: '2026-12-05', to: '2026-12-06' },
    { key: '{ArrowLeft}', from: '2026-12-05', to: '2026-12-04' },
    { key: '{ArrowDown}', from: '2026-12-05', to: '2026-12-12' },
    { key: '{ArrowUp}', from: '2026-12-05', to: '2026-11-28', heading: 'November 2026' },
    { key: '{Home}', from: '2026-12-09', to: '2026-12-06' },
    { key: '{End}', from: '2026-12-09', to: '2026-12-12' },
    { key: '{PageDown}', from: '2026-12-31', to: '2027-01-31', heading: 'January 2027' },
    { key: '{PageUp}', from: '2026-12-31', to: '2026-11-30', heading: 'November 2026' },
    { key: '{Shift>}{PageDown}{/Shift}', from: '2026-12-05', to: '2027-12-05', heading: 'December 2027' },
    { key: '{Shift>}{PageUp}{/Shift}', from: '2026-12-05', to: '2025-12-05', heading: 'December 2025' },
    { key: '{ArrowRight}', from: '2026-12-31', to: '2027-01-01', heading: 'January 2027' },
    { key: '{PageDown}', from: '2026-01-31', to: '2026-02-28', heading: 'February 2026' },
  ];

  it.each(rows)('$key from $from focuses $to', async ({ key, from, to, heading: title }) => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="${from}" aria-label="Date" />`, { imports });
    cell(from).focus();
    await user.keyboard(key);
    expect(focused()).toBe(to);
    expect(cell(to).getAttribute('tabindex')).toBe('0');
    expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
    if (title !== undefined) expect(heading()).toBe(title);
  });

  it('stops at min and max', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-02" min="2026-12-01" max="2026-12-03" />`, { imports });
    cell('2026-12-02').focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(focused()).toBe('2026-12-01');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(focused()).toBe('2026-12-03');
  });

  it('selects the focused day with Enter and Space', async () => {
    const user = userEvent.setup();
    const picks: Date[] = [];
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" (valueChange)="picks($event)" />`, {
      imports,
      componentProperties: { picks: (date: Date) => picks.push(date) },
    });
    cell('2026-12-05').focus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(picks.map((date) => date.getDate())).toEqual([6]);
    await user.keyboard('{ArrowRight} ');
    expect(picks.map((date) => date.getDate())).toEqual([6, 7]);
  });
});

describe('Calendar keyboard, month and year views', () => {
  it('moves by one cell and by one row of four in the year view, and Enter opens the months of the year', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" view="year" />`, { imports });
    expect(heading()).toBe('2016 – 2039');
    cell('2026-01-01').focus();
    await user.keyboard('{ArrowRight}');
    expect(focused()).toBe('2027-01-01');
    await user.keyboard('{ArrowDown}');
    expect(focused()).toBe('2031-01-01');
    await user.keyboard('{Home}');
    expect(focused()).toBe('2016-01-01');
    await user.keyboard('{End}');
    expect(focused()).toBe('2039-01-01');
    await user.keyboard('{PageDown}');
    expect(heading()).toBe('2040 – 2063');
    await user.keyboard('{Enter}');
    expect(document.querySelector('[data-view="month"]')).not.toBeNull();
    expect(heading()).toBe('2063');
  });

  it('opens the day view of a month with Enter and keeps the focus on the focused day', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" view="month" />`, { imports });
    expect(document.querySelectorAll('.cck-calendar__cell-trigger')).toHaveLength(12);
    cell('2026-12-01').focus();
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(heading()).toBe('November 2026');
    expect(focused()).toBe('2026-11-05');
  });
});

describe('Calendar focus after a change', () => {
  const template = `
    <button class="outside">outside</button>
    <cck-calendar [defaultFocusedValue]="'2026-12-05'" [(focusedValue)]="active" [(view)]="view" [min]="min" aria-label="Date" />`;
  const props = () => ({
    active: signal<Date | undefined>(undefined),
    view: signal<CckCalendarView | undefined>('day'),
    min: '2026-12-05',
  });

  const rows: readonly {
    readonly name: string;
    readonly before: () => void;
    readonly change: (user: ReturnType<typeof userEvent.setup>, p: ReturnType<typeof props>) => Promise<void>;
    readonly after: string;
  }[] = [
    {
      name: 'a cell had focus, the parent sets the focused date',
      before: () => {
        cell('2026-12-05').focus();
      },
      change: (_user, p) => {
        p.active.set(new Date(2027, 2, 9));
        return Promise.resolve();
      },
      after: '2027-03-09',
    },
    {
      name: 'a cell had focus, the parent sets the view',
      before: () => {
        cell('2026-12-05').focus();
      },
      change: (_user, p) => {
        p.view.set('month');
        return Promise.resolve();
      },
      after: '2026-12-01',
    },
    {
      name: 'the next button had focus, it is clicked',
      before: () => {
        header('next-trigger').focus();
      },
      change: (user) => user.click(header('next-trigger')),
      after: 'cck-calendar__next-trigger',
    },
    {
      name: 'the previous button had focus and becomes aria-disabled at min',
      before: () => {
        header('prev-trigger').focus();
      },
      change: (user) => user.click(header('prev-trigger')),
      after: 'cck-calendar__prev-trigger',
    },
    {
      name: 'the view trigger had focus, it is clicked',
      before: () => {
        header('view-trigger').focus();
      },
      change: (user) => user.click(header('view-trigger')),
      after: 'cck-calendar__view-trigger',
    },
    {
      name: 'focus is outside, the parent changes the date',
      before: () => {
        must(document.querySelector<HTMLElement>('.outside')).focus();
      },
      change: (_user, p) => {
        p.active.set(new Date(2027, 2, 9));
        return Promise.resolve();
      },
      after: 'outside',
    },
  ];

  it.each(rows)('$name', async ({ before, change, after }) => {
    const user = userEvent.setup();
    const p = props();
    const { fixture } = await render(template, { imports, componentProperties: p });
    before();
    await change(user, p);
    await fixture.whenStable();
    expect(focused()).toBe(after);
  });

  it('focusActiveCell() focuses the cell of the focused date after the first render', async () => {
    const { fixture } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" />`, { imports });
    expect(document.activeElement).toBe(document.body);
    (fixture.debugElement.query(By.directive(CckCalendar)).componentInstance as CckCalendar).focusActiveCell();
    expect(focused()).toBe('2026-12-05');
  });

  it('keeps the focus on the new cell after a Page key that pages the month, inside a shadow root', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`, {
      imports,
    });
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(must(document.querySelector('cck-calendar')));
    const inside = (iso: string): HTMLElement =>
      must(
        shadow.querySelector<HTMLElement>(`.cck-calendar__cell-trigger[data-value="${iso}"]:not([data-outside-month])`),
      );
    inside('2026-12-05').focus();
    expect(shadow.activeElement).toBe(inside('2026-12-05'));
    await user.keyboard('{PageDown}');
    await fixture.whenStable();
    expect(shadow.activeElement).toBe(inside('2027-01-05'));
    host.remove();
  });

  const periodRows: readonly { view: 'month' | 'year'; key: string; from: string; to: string; heading: string }[] = [
    { view: 'month', key: '{Shift>}{PageUp}{/Shift}', from: '2026-06-01', to: '2016-06-01', heading: '2016' },
    { view: 'month', key: '{Shift>}{PageDown}{/Shift}', from: '2026-06-01', to: '2036-06-01', heading: '2036' },
    { view: 'month', key: '{Home}', from: '2026-06-01', to: '2026-01-01', heading: '2026' },
    { view: 'month', key: '{End}', from: '2026-06-01', to: '2026-12-01', heading: '2026' },
    { view: 'month', key: '{PageUp}', from: '2026-06-01', to: '2025-06-01', heading: '2025' },
    { view: 'month', key: '{PageDown}', from: '2026-06-01', to: '2027-06-01', heading: '2027' },
    { view: 'year', key: '{Shift>}{PageUp}{/Shift}', from: '2026-01-01', to: '1786-01-01', heading: '1776 – 1799' },
    { view: 'year', key: '{Shift>}{PageDown}{/Shift}', from: '2026-01-01', to: '2266-01-01', heading: '2256 – 2279' },
  ];

  it.each(periodRows)(
    '$key in the $view view from $from focuses $to',
    async ({ view, key, from, to, heading: title }) => {
      const user = userEvent.setup();
      await render(`<cck-calendar defaultFocusedValue="2026-06-05" view="${view}" aria-label="Date" />`, { imports });
      cell(from).focus();
      await user.keyboard(key);
      expect(focused()).toBe(to);
      expect(cell(to).getAttribute('tabindex')).toBe('0');
      expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
      expect(heading()).toBe(title);
    },
  );

  it('Tab and Shift+Tab visit the previous button, the view trigger, the next button, then the one cell stop', async () => {
    const user = userEvent.setup();
    await render(
      `<button class="before">before</button><cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`,
      {
        imports,
      },
    );
    must(document.querySelector<HTMLElement>('.before')).focus();
    const order: string[] = [];
    for (let step = 0; step < 4; step += 1) {
      await user.tab();
      order.push(focused());
    }
    expect(order).toEqual([
      'cck-calendar__prev-trigger',
      'cck-calendar__view-trigger',
      'cck-calendar__next-trigger',
      '2026-12-05',
    ]);
    await user.tab({ shift: true });
    expect(focused()).toBe('cck-calendar__next-trigger');
    await user.tab({ shift: true });
    expect(focused()).toBe('cck-calendar__view-trigger');
  });
});
