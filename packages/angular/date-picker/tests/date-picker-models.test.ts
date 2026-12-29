import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckDatePickerImports, type DateRange } from '../index';
import { dayButton, frames, segment, shown, stubOverlayApis, trigger, ymd } from './fixtures';

const imports = [...CckDatePickerImports];
const day = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker value', () => {
  it('reports only a user edit, and never a parent write', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(day('2026-12-05'));
    const onChange = vi.fn();
    const view = await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="value()" (valueChangeDetails)="onChange($event)" />`,
      { imports, componentProperties: { value, onChange } },
    );
    value.set(day('2026-12-24'));
    view.fixture.detectChanges();
    await view.fixture.whenStable();
    expect(shown()).toEqual(['12', '24', '2026']);
    expect(onChange).not.toHaveBeenCalled();
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ymd((onChange.mock.calls[0]?.[0] as { value: Date }).value)).toBe('2026-12-25');
  });

  it('two-way binds the value and gives a new Date each time', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(day('2026-12-05'));
    const first = value();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    expect(ymd(value())).toBe('2026-12-06');
    expect(value()).not.toBe(first);
  });

  it('keeps the time of the value when a day is picked in the calendar, and 00:00 from null', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(new Date(2026, 11, 5, 14, 35, 20));
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect([value()?.getHours(), value()?.getMinutes(), value()?.getSeconds(), value()?.getDate()]).toEqual([
      14, 35, 20, 10,
    ]);
    value.set(null);
    await frames();
    await user.click(trigger());
    await user.click(dayButton('2026-12-11'));
    expect([value()?.getHours(), value()?.getMinutes(), value()?.getDate()]).toEqual([0, 0, 11]);
  });

  it('takes ISO texts for min, max and defaultFocusedValue', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" min="2026-12-03" max="2026-12-20" defaultFocusedValue="2026-12-10" />`,
      {
        imports,
      },
    );
    await user.click(trigger());
    expect(
      dayButton('2026-12-02').closest('[data-disabled]') ?? dayButton('2026-12-02').hasAttribute('data-disabled'),
    ).toBeTruthy();
    // The focus moves to the day in a later frame.
    await frames();
    expect(document.activeElement).toBe(dayButton('2026-12-10'));
  });

  it('reports the typed value, and an invalid one is still reported', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" min="2026-12-10" (valueChangeDetails)="onChange($event)" /><button type="button">out</button>`,
      { imports, componentProperties: { onChange } },
    );
    segment('month').focus();
    await user.keyboard('12052026');
    expect(ymd((onChange.mock.calls.at(-1)?.[0] as { value: Date }).value)).toBe('2026-12-05');
    await user.click(document.querySelectorAll('button')[1]);
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(true);
  });
});

describe('DatePicker isDateUnavailable', () => {
  it('a typed blocked date makes the control invalid', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(null);
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [isDateUnavailable]="blocked" [(value)]="value" />`,
      { imports, componentProperties: { value, blocked: (date: Date) => date.getDate() === 9 } },
    );
    segment('month').focus();
    await user.keyboard('12092026');
    await user.tab();
    await user.tab();
    expect(ymd(value())).toBe('2026-12-09');
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(true);
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(false);
  });
});

describe('DateRangePicker value', () => {
  it('two-way binds a range and gives new Dates', async () => {
    const user = userEvent.setup();
    const value = signal<DateRange | null>({ start: day('2026-12-05'), end: day('2026-12-12') });
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [(value)]="value" />`, {
      imports,
      componentProperties: { value },
    });
    segment('day', 'End date').focus();
    await user.keyboard('{ArrowUp}');
    expect([ymd(value()?.start), ymd(value()?.end)]).toEqual(['2026-12-05', '2026-12-13']);
  });

  it('shows a range written from outside in both fields, and empties both for null, without reporting', async () => {
    const value = signal<DateRange | null>(null);
    const onChange = vi.fn();
    const view = await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="value()" (valueChangeDetails)="onChange($event)" />`,
      { imports, componentProperties: { value, onChange } },
    );
    value.set({ start: day('2026-12-05'), end: day('2026-12-12') });
    view.fixture.detectChanges();
    await view.fixture.whenStable();
    expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
    value.set(null);
    view.fixture.detectChanges();
    await view.fixture.whenStable();
    expect(shown()).toEqual(['mm', 'dd', 'yyyy', 'mm', 'dd', 'yyyy']);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePicker and Time field on one value', () => {
  it('keeps the time on a day pick and the day on a time edit', async () => {
    const user = userEvent.setup();
    const value = signal<Date | null>(new Date(2026, 11, 5, 14, 35));
    await render(
      `<cck-date-picker aria-label="Day" locale="en-US" [(value)]="value" /><cck-time-field aria-label="Time" locale="en-US" [(value)]="value" />`,
      { imports: [...imports, ...CckTimeFieldImports], componentProperties: { value } },
    );
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect([value()?.getDate(), value()?.getHours(), value()?.getMinutes()]).toEqual([10, 14, 35]);
    const hour = document.querySelector<HTMLElement>('cck-time-field [data-type="hour"]');
    hour?.focus();
    await user.keyboard('{ArrowUp}');
    expect([value()?.getDate(), value()?.getHours(), value()?.getMinutes()]).toEqual([10, 15, 35]);
  });
});
