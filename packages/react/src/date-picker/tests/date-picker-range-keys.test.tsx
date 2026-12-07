// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frames, Picker, RangePicker, segment, shown, stubTopLayer, trigger, ymd } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DateRangePicker between the two fields', () => {
  it('moves focus to the first end segment when a digit fills the last start segment', async () => {
    const user = userEvent.setup();
    render(<RangePicker />);
    segment('year', 'Start date').focus();
    await user.keyboard('2026');
    expect(document.activeElement).toBe(segment('month', 'End date'));
  });

  it('moves with ArrowRight on the last start segment and ArrowLeft on the first end segment', async () => {
    const user = userEvent.setup();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('moves with Backspace on the empty first end segment', async () => {
    const user = userEvent.setup();
    render(<RangePicker />);
    segment('month', 'End date').focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('keeps focus at the two outer edges', async () => {
    const user = userEvent.setup();
    render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    segment('month', 'Start date').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    segment('year', 'End date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year', 'End date'));
  });

  it('keeps focus at the ends of a Date picker', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    segment('year').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    segment('month').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
  });
});

describe('DatePicker locale', () => {
  it('shows Persian segments and a Persian calendar, and reports a Gregorian Date', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker locale="fa-IR" defaultValue="2026-12-05" onValueChange={onValueChange} />);
    expect(shown()).toContain('۱۴۰۵');
    await user.click(trigger());
    await frames();
    const heading = document.querySelector('.cck-calendar__heading')?.textContent ?? '';
    expect(heading).toMatch(/۱۴۰۵/);
    const cells = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')];
    const cell = cells.find((element) => element.dataset.outside === undefined && element.textContent === '۱۸');
    await user.click(cell ?? cells[20]);
    const reported = onValueChange.mock.calls[0]?.[0] as Date;
    expect(reported.getFullYear()).toBe(2026);
    expect(ymd(reported)).toMatch(/^2026-12-/);
  });
});
