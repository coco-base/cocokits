import { Component } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, provideCckCalendarHost } from '../index';
import { cell, header, heading, must } from './helpers';

/** A component that renders a calendar in its own template, as a date picker does. */
@Component({
  selector: 'test-picker',
  imports: [CckCalendarImports],
  providers: [provideCckCalendarHost()],
  template: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Picker"><ng-content /></cck-calendar>`,
})
class Picker {
  readonly label = 'picker';
}

/** The same, with a calendar template of its own written inside the calendar tag. */
@Component({
  selector: 'test-picker-own',
  imports: [CckCalendarImports],
  providers: [provideCckCalendarHost()],
  template: `<cck-calendar defaultFocusedValue="2026-12-05" aria-label="Picker"
    ><button cckCalendarCellTrigger class="own" *cckCalendarCellDef="let cell">{{ cell.text }}</button><ng-content
  /></cck-calendar>`,
})
class PickerWithOwnCell {
  readonly label = 'picker with its own cell';
}

const imports = [...CckCalendarImports, Picker, PickerWithOwnCell];

describe('Calendar templates written as children of a component that hosts the calendar', () => {
  const template = `
    <test-picker>
      <button cckCalendarCellTrigger class="outer" *cckCalendarCellDef="let cell">{{ cell.text }}</button>
      <ng-template cckCalendarHeader>
        <button cckCalendarPrevTrigger class="outer-prev"></button>
        <cck-calendar-heading />
        <button cckCalendarNextTrigger class="outer-next"></button>
      </ng-template>
    </test-picker>`;

  it("render in the host's calendar and act as the default parts", async () => {
    const user = userEvent.setup();
    const { container } = await render(template, { imports });
    expect(container.querySelectorAll('button.outer.cck-calendar__cell-trigger')).toHaveLength(35);
    expect(cell('2026-12-05').getAttribute('data-value')).toBe('2026-12-05');
    expect(heading()).toBe('December 2026');
    await user.click(must(container.querySelector<HTMLElement>('.outer-next')));
    expect(heading()).toBe('January 2027');
    expect(cell('2027-01-15').classList.contains('outer')).toBe(true);
    expect(container.querySelector('.cck-calendar__view-trigger')).toBeNull();
  });

  it("show the calendar's own cell template over the one of the host", async () => {
    const { container } = await render(
      `<test-picker-own><button cckCalendarCellTrigger class="outer" *cckCalendarCellDef="let cell">{{ cell.text }}</button></test-picker-own>`,
      { imports },
    );
    expect(container.querySelectorAll('button.own')).toHaveLength(35);
    expect(container.querySelector('button.outer')).toBeNull();
  });

  it('draw the default layout when there is no template', async () => {
    const { container } = await render(`<test-picker />`, { imports });
    expect(container.querySelectorAll('.cck-calendar__cell-trigger')).toHaveLength(35);
    expect(container.querySelector('.outer')).toBeNull();
    expect(header('view-trigger')).toBeDefined();
  });
});
