import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type DateRange } from '../index';
import { cell, day } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar default layout', () => {
  it('renders the parts of the anatomy from the one tag', async () => {
    const { container } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`, {
      imports,
    });
    const root = container.querySelector('cck-calendar');
    expect(root?.className).toBe('cck-calendar');
    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.getAttribute('data-view')).toBe('day');
    expect(root?.getAttribute('aria-label')).toBe('Date');
    expect(container.querySelector('div.cck-calendar__header')).not.toBeNull();
    const buttons = [...container.querySelectorAll('.cck-calendar__header button')];
    expect(buttons.map((button) => button.className)).toEqual([
      'cck-calendar__prev-trigger',
      'cck-calendar__view-trigger',
      'cck-calendar__next-trigger',
    ]);
    expect(buttons.every((button) => button.getAttribute('type') === 'button')).toBe(true);
    expect(container.querySelector('cck-calendar-heading.cck-calendar__heading')?.textContent).toBe('December 2026');
    expect(container.querySelector('.cck-calendar__view-trigger-icon')?.getAttribute('aria-hidden')).toBe('true');
    expectLiveText(container);
    expectGrid(container);
  });

  function expectLiveText(container: HTMLElement): void {
    const live = container.querySelector('[aria-live="polite"]');
    expect(live?.className).toBe('cck-calendar__announcement');
    expect(live?.getAttribute('aria-atomic')).toBe('true');
    expect(live?.textContent).toBe('December 2026');
    expect(live?.closest('button')).toBeNull();
  }

  function expectGrid(container: HTMLElement): void {
    const grid = container.querySelector('table');
    expect(grid?.getAttribute('role')).toBe('grid');
    expect(grid?.getAttribute('aria-labelledby')).toBe(container.querySelector('cck-calendar-heading')?.id);
    expect(grid?.getAttribute('aria-multiselectable')).toBeNull();
    expect(container.querySelectorAll('thead th[scope="col"]')).toHaveLength(7);
    expect(container.querySelectorAll('tbody tr.cck-calendar__grid-row')).toHaveLength(5);
    expect(container.querySelectorAll('td[role="gridcell"].cck-calendar__cell')).toHaveLength(35);
    expect(container.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
    expect(container.querySelector('.cck-calendar__cell-trigger[tabindex="0"]')?.getAttribute('data-value')).toBe(
      '2026-12-05',
    );
  }

  it('draws the icons of the three header parts from the base icons', async () => {
    const { container } = await render('<cck-calendar defaultFocusedValue="2026-12-05" />', { imports });
    const icons = [...container.querySelectorAll('.cck-calendar__header cck-svg-icon')];
    expect(icons.map((icon) => icon.getAttribute('data-icon'))).toEqual([
      'chevron-left',
      'chevron-down',
      'chevron-right',
    ]);
  });

  it('keeps the own content of a header button and draws no icon in it', async () => {
    const { container } = await render(
      '<cck-calendar defaultFocusedValue="2026-12-05"><ng-template cckCalendarHeader><button cckCalendarNextTrigger>Next</button></ng-template></cck-calendar>',
      { imports },
    );
    const next = container.querySelector('.cck-calendar__next-trigger');
    expect(next?.textContent).toBe('Next');
    expect(next?.querySelector('cck-svg-icon')).toBeNull();
  });

  it('selects a day by click, reports it once, keeps the time and does nothing for the same day', async () => {
    const user = userEvent.setup();
    const picked: Date[] = [];
    const { fixture } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [value]="value()" (valueChange)="picked($event)" />`,
      {
        imports,
        componentProperties: {
          value: signal<Date | null>(new Date(2026, 11, 2, 14, 30)),
          picked: (date: Date) => picked.push(date),
        },
      },
    );
    await user.click(day('2026-12-10'));
    expect(picked).toHaveLength(1);
    expect(picked[0]).toEqual(new Date(2026, 11, 10, 14, 30));
    await user.click(day('2026-12-02'));
    expect(picked).toHaveLength(2);
    await user.click(day('2026-12-02'));
    expect(picked).toHaveLength(2);
    expect(fixture.componentInstance).toBeDefined();
  });

  it('has no data-range on the root', async () => {
    await render(`<cck-calendar aria-label="Date" />`, { imports });
    expect(document.querySelector('.cck-calendar')?.hasAttribute('data-range')).toBe(false);
  });

  it('marks the selected day', async () => {
    await render(`<cck-calendar [value]="value" />`, {
      imports,
      componentProperties: { value: new Date(2026, 11, 5) },
    });
    expect(cell('2026-12-05').closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(cell('2026-12-05').hasAttribute('data-selected')).toBe(true);
    expect(cell('2026-12-06').closest('td')?.getAttribute('aria-selected')).toBe('false');
  });
});

describe('Range calendar', () => {
  it('is multiselectable and sets the range with two picks', async () => {
    const user = userEvent.setup();
    const ranges: DateRange[] = [];
    const { container } = await render(
      `<cck-range-calendar defaultFocusedValue="2026-12-05" (valueChange)="onChange($event)" />`,
      {
        imports,
        componentProperties: { onChange: (range: DateRange) => ranges.push(range) },
      },
    );
    expect(container.querySelector('table')?.getAttribute('aria-multiselectable')).toBe('true');
    await user.click(day('2026-12-10'));
    expect(ranges).toHaveLength(0);
    await user.click(day('2026-12-03'));
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toEqual({ start: new Date(2026, 11, 3), end: new Date(2026, 11, 10) });
    expect(cell('2026-12-03').hasAttribute('data-range-start')).toBe(true);
    expect(cell('2026-12-10').hasAttribute('data-range-end')).toBe(true);
    expect(cell('2026-12-06').closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('group')).toBeDefined();
  });

  it.each([
    { tag: 'cck-calendar', headerName: 'the built-in header', template: '' },
    { tag: 'cck-range-calendar', headerName: 'the built-in header', template: '' },
    {
      tag: 'cck-calendar',
      headerName: 'a header template',
      template: '<ng-template cckCalendarHeader><b>Own</b></ng-template>',
    },
    {
      tag: 'cck-range-calendar',
      headerName: 'a header template',
      template: '<ng-template cckCalendarHeader><b>Own</b></ng-template>',
    },
  ])('renders the announcement of $tag last, after the grids, with $headerName', async ({ tag, template }) => {
    await render(
      `<${tag} defaultFocusedValue="2026-12-05" [numberOfMonths]="2" aria-label="Date">${template}</${tag}>`,
      {
        imports,
      },
    );
    const root = document.querySelector(tag);
    expect(root?.querySelector('.cck-calendar__header > b')?.textContent).toBe(template ? 'Own' : undefined);
    expect(root?.lastElementChild?.className).toBe('cck-calendar__announcement');
    expect([...(root?.children ?? [])].map((child) => child.localName)).toEqual(['div', 'table', 'table', 'span']);
  });
});
