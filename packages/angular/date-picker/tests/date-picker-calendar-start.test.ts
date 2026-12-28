import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports, type DateRange } from '../index';
import { dayButton, frames, must, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];
const tags = ['cck-date-picker', 'cck-date-range-picker'] as const;
const calendar = (): Element => must(document.querySelector('.cck-calendar'));
const tabStop = (): string | null =>
  must(document.querySelector('.cck-calendar__cell-trigger[tabindex="0"]')).getAttribute('data-value');

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(tags)('%s start of the calendar', (tag) => {
  it('the popup opens on defaultFocusedValue, each time it opens', async () => {
    const user = userEvent.setup();
    await render(`<${tag} aria-label="Visit" locale="en-US" defaultFocusedValue="2026-12-05" />`, { imports });
    await user.click(trigger());
    expect(tabStop()).toBe('2026-12-05');
    await user.keyboard('{PageDown}');
    expect(tabStop()).toBe('2027-01-05');
    await user.keyboard('{Escape}');
    await frames();
    await user.click(trigger());
    expect(tabStop()).toBe('2026-12-05');
  });

  it('the popup opens on defaultView, each time it opens', async () => {
    const user = userEvent.setup();
    await render(`<${tag} aria-label="Visit" locale="en-US" defaultFocusedValue="2026-12-05" defaultView="month" />`, {
      imports,
    });
    await user.click(trigger());
    expect(calendar().getAttribute('data-view')).toBe('month');
    await user.click(must(document.querySelector('.cck-calendar__cell-trigger[data-value="2026-12-01"]')));
    expect(calendar().getAttribute('data-view')).toBe('day');
    await user.keyboard('{Escape}');
    await frames();
    await user.click(trigger());
    expect(calendar().getAttribute('data-view')).toBe('month');
  });
});

describe('DatePicker value written while the popup is closed', () => {
  it('shows a value written while the popup is closed when it opens', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(new Date(2026, 11, 5));
    const { fixture } = await render(`<cck-date-picker aria-label="Visit" locale="en-US" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    await user.click(trigger());
    await user.keyboard('{PageDown}{Escape}');
    await frames();
    value.set(new Date(2027, 2, 9));
    await fixture.whenStable();
    await user.click(trigger());
    expect(tabStop()).toBe('2027-03-09');
    expect(dayButton('2027-03-09').hasAttribute('data-selected')).toBe(true);
  });

  it('shows the start of a range written while the popup is closed when it opens', async () => {
    const user = userEvent.setup();
    const value = signal<DateRange | null>(null);
    const { fixture } = await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    value.set({ start: new Date(2027, 2, 9), end: new Date(2027, 3, 2) });
    await fixture.whenStable();
    await user.click(trigger());
    expect(tabStop()).toBe('2027-03-09');
  });
});
