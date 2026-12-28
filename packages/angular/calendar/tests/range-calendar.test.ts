import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type DateRange } from '../index';
import { cell } from './helpers';

const imports = [...CckCalendarImports];

/** The days of the page that carry an attribute. */
const withAttribute = (name: string): string[] =>
  [...document.querySelectorAll(`.cck-calendar__cell-trigger[${name}]:not([data-outside-month])`)].map(
    (button) => button.getAttribute('data-value') ?? '',
  );

describe('Range calendar through the DOM', () => {
  const template = (attributes = ''): string =>
    `<cck-range-calendar defaultFocusedValue="2026-12-05" aria-label="Trip" ${attributes} (valueChange)="ranges.push($event)" />`;
  const props = () => ({ ranges: [] as DateRange[] });

  it.each([{ view: 'day' }, { view: 'month' }, { view: 'year' }])(
    'has data-range on the root in the $view view, also disabled',
    async ({ view }) => {
      await render(`<cck-range-calendar view="${view}" [disabled]="true" aria-label="Trip" />`, { imports });
      const root = document.querySelector('.cck-calendar');
      expect(root?.getAttribute('data-view')).toBe(view);
      expect(root?.getAttribute('data-range')).toBe('');
    },
  );

  it('shows the preview under the pointer, and the focus, after the first pick', async () => {
    const user = userEvent.setup();
    const p = props();
    await render(template(), { imports, componentProperties: p });
    await user.click(cell('2026-12-08'));
    expect(withAttribute('data-selected')).toEqual(['2026-12-08']);
    await user.hover(cell('2026-12-11'));
    expect(withAttribute('data-selected')).toEqual(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    expect(withAttribute('data-range-start')).toEqual(['2026-12-08']);
    expect(withAttribute('data-range-end')).toEqual(['2026-12-11']);
    cell('2026-12-08').focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(withAttribute('data-range-start')).toEqual(['2026-12-06']);
    expect(withAttribute('data-range-end')).toEqual(['2026-12-08']);
    expect(p.ranges).toHaveLength(0);
  });

  it('orders the two picks, reports once, and gives a one-day range for the same day', async () => {
    const user = userEvent.setup();
    const p = props();
    await render(template(), { imports, componentProperties: p });
    await user.click(cell('2026-12-12'));
    await user.click(cell('2026-12-09'));
    expect(p.ranges).toEqual([{ start: new Date(2026, 11, 9), end: new Date(2026, 11, 12) }]);
    await user.click(cell('2026-12-20'));
    await user.click(cell('2026-12-20'));
    expect(p.ranges[1]).toEqual({ start: new Date(2026, 11, 20), end: new Date(2026, 11, 20) });
    expect(p.ranges).toHaveLength(2);
  });

  it('drops the first pick with Escape, and only then consumes the key', async () => {
    const user = userEvent.setup();
    const p = props();
    const seen: boolean[] = [];
    await render(`<div (keydown)="seen.push($event.defaultPrevented)">${template()}</div>`, {
      imports,
      componentProperties: { ...p, seen },
    });
    cell('2026-12-05').focus();
    await user.keyboard('{Escape}');
    expect(seen).toEqual([false]);
    await user.click(cell('2026-12-08'));
    cell('2026-12-08').focus();
    await user.keyboard('{Escape}');
    expect(seen).toEqual([false, true]);
    expect(withAttribute('data-selected')).toEqual([]);
    await user.click(cell('2026-12-10'));
    expect(p.ranges).toHaveLength(0);
  });

  it.each([
    { name: 'refuses', attribute: '', reaches: false },
    { name: 'allows, with non-contiguous ranges,', attribute: 'allowNonContiguousRanges', reaches: true },
  ])('$name a range over a blocked day', async ({ attribute, reaches }) => {
    const user = userEvent.setup();
    const p = props();
    await render(
      `<cck-range-calendar defaultFocusedValue="2026-12-05" ${attribute} [isDateUnavailable]="blocked" (valueChange)="ranges.push($event)" />`,
      { imports, componentProperties: { ...p, blocked: (date: Date) => date.getDate() === 11 } },
    );
    await user.click(cell('2026-12-09'));
    expect(cell('2026-12-11').getAttribute('aria-disabled')).toBe('true');
    expect(cell('2026-12-11').hasAttribute('data-unavailable')).toBe(true);
    for (const iso of ['2026-12-12', '2026-12-13']) expect(cell(iso).hasAttribute('data-disabled')).toBe(!reaches);
    await user.click(cell('2026-12-13'));
    expect(p.ranges.length > 0).toBe(reaches);
  });

  it('lets the arrow keys land on a blocked day and a day the range rule disables', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-range-calendar defaultFocusedValue="2026-12-05" [isDateUnavailable]="blocked" max="2026-12-14" />`,
      {
        imports,
        componentProperties: { blocked: (date: Date) => date.getDate() === 11 },
      },
    );
    await user.click(cell('2026-12-09'));
    cell('2026-12-09').focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-11'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-12'));
    expect(cell('2026-12-12').hasAttribute('data-disabled')).toBe(true);
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-14'));
  });

  it.each([
    {
      name: 'a date before min',
      active: new Date(2026, 11, 5),
      min: '2026-12-10',
      max: '2026-12-30',
      stop: '2026-12-10',
    },
    {
      name: 'a date after max',
      active: new Date(2026, 11, 25),
      min: '2026-12-01',
      max: '2026-12-12',
      stop: '2026-12-12',
    },
  ])(
    'clamps a focusedValue of the parent to min and max: $name, cck-range-calendar',
    async ({ active, min, max, stop }) => {
      const reports: Date[] = [];
      await render(
        `<cck-range-calendar [focusedValue]="active" [min]="min" [max]="max" (focusedValueChange)="reports.push($event)" aria-label="Date" />`,
        {
          imports,
          componentProperties: { active, min, max, reports },
        },
      );
      expect(cell(stop).getAttribute('tabindex')).toBe('0');
      expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
      expect(reports).toHaveLength(0);
    },
  );

  it('clamps the focusedValue of the parent again when max is tightened later, cck-range-calendar', async () => {
    const max = signal<string>('2026-12-30');
    const active = signal<Date | undefined>(new Date(2026, 11, 20));
    const reports: Date[] = [];
    const { fixture } = await render(
      `<cck-range-calendar [focusedValue]="active()" [min]="'2026-12-01'" [max]="max()" (focusedValueChange)="reports.push($event)" aria-label="Date" />`,
      { imports, componentProperties: { active, max, reports } },
    );
    expect(cell('2026-12-20').getAttribute('tabindex')).toBe('0');
    max.set('2026-12-12');
    await fixture.whenStable();
    expect(cell('2026-12-12').getAttribute('tabindex')).toBe('0');
    expect(active()).toEqual(new Date(2026, 11, 20));
    expect(reports).toHaveLength(0);
  });
});
