import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { cell, header, heading } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar cell def', () => {
  const template = `
    <cck-calendar defaultFocusedValue="2026-12-05" aria-label="Delivery" [value]="value" [view]="view" (valueChange)="picks.push($event)">
      <button cckCalendarCellTrigger class="mine" *cckCalendarCellDef="let cell">
        {{ cell.text }}<i class="dot" [hidden]="!cell.today">.</i>
      </button>
    </cck-calendar>`;
  const props = (view = 'day') => ({ value: new Date(2026, 11, 7), view, picks: [] as Date[] });

  it("renders the author's button in every day cell with the cell's attributes", async () => {
    const { container } = await render(template, { imports, componentProperties: props() });
    const buttons = [...container.querySelectorAll('td.cck-calendar__cell > button')];
    expect(buttons).toHaveLength(35);
    for (const button of buttons) {
      expect(button.className).toBe('mine cck-calendar__cell-trigger');
      expect(button.getAttribute('type')).toBe('button');
      expect(button.getAttribute('data-value')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(button.getAttribute('aria-label')).not.toBeNull();
    }
    expect(buttons.filter((button) => button.getAttribute('tabindex') === '0')).toHaveLength(1);
    expect(cell('2026-12-07').textContent.trim()).toBe('7.');
    expect(cell('2026-12-07').querySelector('.dot')).not.toBeNull();
    expect(cell('2026-12-07').hasAttribute('data-selected')).toBe(true);
    expect(container.querySelector('.cck-calendar__cell-trigger:not(.mine)')).toBeNull();
  });

  it('acts as the default button: a click selects and the keys move the focus', async () => {
    const user = userEvent.setup();
    const p = props();
    await render(template, { imports, componentProperties: p });
    await user.click(cell('2026-12-09'));
    expect(p.picks).toEqual([new Date(2026, 11, 9)]);
    cell('2026-12-09').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-10'));
  });

  it('keeps the default cells in the month and year views', async () => {
    const { container } = await render(template, { imports, componentProperties: props('month') });
    expect(container.querySelectorAll('.cck-calendar__cell-trigger')).toHaveLength(12);
    expect(container.querySelector('.cck-calendar__cell-trigger.mine')).toBeNull();
    expect(container.querySelector('.dot')).toBeNull();
  });

  it('shows the template in every grid of several months', async () => {
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [numberOfMonths]="2">
        <button cckCalendarCellTrigger class="mine" *cckCalendarCellDef="let cell">{{ cell.text }}</button>
      </cck-calendar>`,
      { imports },
    );
    expect(container.querySelectorAll('table')).toHaveLength(2);
    expect(container.querySelectorAll('button.mine')).toHaveLength(container.querySelectorAll('td button').length);
  });

  it('an empty cckCalendarCellTrigger in a cell def shows the day number', async () => {
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05"><button cckCalendarCellTrigger *cckCalendarCellDef="let cell"></button></cck-calendar>`,
      { imports },
    );
    const buttons = [...container.querySelectorAll('td.cck-calendar__cell > button')];
    expect(buttons).toHaveLength(35);
    for (const button of buttons) expect(button.textContent.trim()).toMatch(/^\d{1,2}$/);
    expect(cell('2026-12-07').textContent.trim()).toBe('7');
  });

  it('keeps the content written inside a cckCalendarCellTrigger', async () => {
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05"><button cckCalendarCellTrigger *cckCalendarCellDef="let cell">D{{ cell.text }}</button></cck-calendar>`,
      { imports },
    );
    expect(cell('2026-12-07').textContent.trim()).toBe('D7');
  });

  it('fails with a clear message for a cell trigger outside a cell', async () => {
    await expect(render(`<button cckCalendarCellTrigger></button>`, { imports })).rejects.toThrow(
      /cckCalendarCellTrigger must be placed inside a <cck-calendar>/,
    );
  });
});

describe('Calendar header template', () => {
  const template = `
    <cck-calendar defaultFocusedValue="2026-12-05" aria-label="Report">
      <ng-template cckCalendarHeader>
        <button cckCalendarViewTrigger class="mine"><cck-calendar-heading /><cck-calendar-view-trigger-icon /></button>
        <span class="own">Own text</span>
        <button cckCalendarNextTrigger class="mine-next">Later</button>
        <button cckCalendarPrevTrigger class="mine-prev"></button>
      </ng-template>
    </cck-calendar>`;

  it('renders the author header inside the header part, with the parts in the order written', async () => {
    const { container } = await render(template, { imports });
    const part = container.querySelector('div.cck-calendar__header');
    expect([...(part?.children ?? [])].map((child) => child.className)).toEqual([
      'mine cck-calendar__view-trigger',
      'own',
      'mine-next cck-calendar__next-trigger',
      'mine-prev cck-calendar__prev-trigger',
    ]);
    expect(container.querySelector('.cck-calendar__next-trigger')?.textContent).toBe('Later');
    expect(heading()).toBe('December 2026');
  });

  it('gives the author parts the behaviour of the default ones', async () => {
    const user = userEvent.setup();
    await render(template, { imports });
    await user.click(header('next-trigger'));
    expect(heading()).toBe('January 2027');
    await user.click(header('prev-trigger'));
    await user.click(header('prev-trigger'));
    expect(heading()).toBe('November 2026');
    expect(header('prev-trigger').getAttribute('aria-label')).toBe('Previous month');
    await user.click(header('view-trigger'));
    expect(document.querySelector('[data-view="year"]')).not.toBeNull();
    expect(header('next-trigger').getAttribute('aria-label')).toBe('Next 24 years');
    expect(document.querySelector('.cck-calendar__announcement')?.textContent).toBe(heading());
  });

  it('draws no default header next to it', async () => {
    const { container } = await render(template, { imports });
    expect(container.querySelectorAll('.cck-calendar__next-trigger')).toHaveLength(1);
    expect(container.querySelectorAll('.cck-calendar__view-trigger')).toHaveLength(1);
  });

  it('shows own content in the heading in place of its text, and the heading text when the tag is empty', async () => {
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">
        <ng-template cckCalendarHeader>
          <button cckCalendarViewTrigger><cck-calendar-heading><b class="mine">Pick a date</b></cck-calendar-heading></button>
        </ng-template>
      </cck-calendar>`,
      { imports },
    );
    expect(document.querySelector('.cck-calendar__heading .mine')?.textContent).toBe('Pick a date');
    expect(heading()).toBe('Pick a date');
  });

  it('shows the heading text in an empty cck-calendar-heading tag', async () => {
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" />`, { imports });
    expect(heading()).toBe('December 2026');
    expect(document.querySelector('.cck-calendar__heading')?.children).toHaveLength(0);
  });
});

describe('Calendar own names', () => {
  const template = `
    <cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date" [labels]="{ previousMonth: 'Config' }">
      <ng-template cckCalendarHeader>
        <button cckCalendarPrevTrigger [aria-label]="own"></button>
        <button cckCalendarNextTrigger [aria-label]="own"></button>
        <button cckCalendarViewTrigger [aria-label]="own"></button>
      </ng-template>
      <button cckCalendarCellTrigger *cckCalendarCellDef="let cell" [aria-label]="own"></button>
    </cck-calendar>`;
  const names = (): (string | null)[] =>
    [header('prev-trigger'), header('next-trigger'), header('view-trigger'), cell('2026-12-07')].map((button) =>
      button.getAttribute('aria-label'),
    );

  it('follows a bound aria-label of a button, and takes the default name again when it goes away', async () => {
    const own: { own: string | undefined } = { own: 'own' };
    const { rerender } = await render(template, { imports, componentProperties: own });
    expect(names()).toEqual(['own', 'own', 'own', 'own']);
    await rerender({ componentProperties: { own: 'changed' } });
    expect(names()).toEqual(['changed', 'changed', 'changed', 'changed']);
    const computed = ['Config', 'Next month', 'December 2026, choose month and year', 'Monday, December 7, 2026'];
    await rerender({ componentProperties: { own: undefined } });
    expect(names()).toEqual(computed);
    await rerender({ componentProperties: { own: '' } });
    expect(names()).toEqual(computed);
  });

  it('takes the written aria-label of a cell button', async () => {
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">
        <button cckCalendarCellTrigger *cckCalendarCellDef="let cell" aria-label="written"></button>
      </cck-calendar>`,
      { imports },
    );
    expect(cell('2026-12-07').getAttribute('aria-label')).toBe('written');
  });

  it('keeps the full date when the name of a cell button is bound as an attribute, which is not the input', async () => {
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Date">
        <button cckCalendarCellTrigger *cckCalendarCellDef="let cell" [attr.aria-label]="'own'"></button>
      </cck-calendar>`,
      { imports },
    );
    expect(cell('2026-12-07').getAttribute('aria-label')).toBe('Monday, December 7, 2026');
  });
});
