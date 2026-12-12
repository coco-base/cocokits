import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports } from '@cocokits/angular/calendar';
import { CckDatePickerImports } from '../index';
import { content, dayButton, frames, must, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports, ...CckCalendarImports];

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker templates', () => {
  it('replaces the trigger icon with the template, inside the icon part', async () => {
    await render(
      `<cck-date-picker aria-label="Visit"><ng-template cckDatePickerTriggerIcon><b class="own-icon">+</b></ng-template></cck-date-picker>`,
      { imports },
    );
    const icon = must(document.querySelector('.cck-date-picker__trigger-icon'));
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('.own-icon')?.textContent).toBe('+');
    expect(icon.querySelector('svg')).toBeNull();
  });

  it('draws the icon of the theme without a template', async () => {
    await render(`<cck-date-picker aria-label="Visit" />`, { imports });
    expect(must(document.querySelector('.cck-date-picker__trigger-icon')).querySelector('svg')).not.toBeNull();
  });

  it('shows the cell and header templates written as children in the calendar of the picker', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v">
         <button type="button" cckCalendarCellTrigger class="own-cell" *cckCalendarCellDef="let cell">{{ cell.text }}</button>
         <ng-template cckCalendarHeader><span class="own-header">header</span></ng-template>
         <p class="area">area</p>
       </cck-date-picker>`,
      { imports, componentProperties: { v: new Date(2026, 11, 5) } },
    );
    expect(document.querySelector('.own-cell')).toBeNull();
    await user.click(trigger());
    await frames();
    const popup = must(content());
    expect(popup.querySelectorAll('.own-cell').length).toBeGreaterThan(27);
    expect(popup.querySelector('.own-header')?.textContent).toBe('header');
    expect(popup.querySelector('.cck-calendar__prev-trigger')).toBeNull();
    expect(popup.querySelector('.area')?.textContent).toBe('area');
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(content()).toBeNull();
  });

  it('shows the day numbers in the calendar of the picker, also for an empty cell trigger', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v">
         <button type="button" cckCalendarCellTrigger *cckCalendarCellDef="let cell"></button>
       </cck-date-picker>`,
      { imports, componentProperties: { v: new Date(2026, 11, 5) } },
    );
    await user.click(trigger());
    await frames();
    expect(dayButton('2026-12-10').textContent.trim()).toBe('10');
  });

  it('closes with picker.close() from a button in the content area', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker #picker aria-label="Visit" [closeOnSelect]="false"><button type="button" class="done" (click)="picker.close()">Done</button></cck-date-picker>`,
      { imports },
    );
    await user.click(trigger());
    await frames();
    await user.click(must(document.querySelector<HTMLElement>('.done')));
    await frames();
    expect(content()).toBeNull();
  });
});

describe('DatePicker selector', () => {
  it('creates no part from an attribute on another element', async () => {
    await render(`<div cckDatePicker aria-label="x"></div>`, { imports });
    expect(document.querySelector('.cck-date-picker')).toBeNull();
    expect(document.querySelector('[role="spinbutton"]')).toBeNull();
  });
});
