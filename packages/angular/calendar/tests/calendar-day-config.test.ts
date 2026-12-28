import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports, type CckCalendarDay } from '../index';
import { cell, must } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar blocked days and the day config', () => {
  it('blocks a day by the function, by the day config, and by both, and keeps it focusable', async () => {
    const user = userEvent.setup();
    const picks: Date[] = [];
    await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [isDateUnavailable]="blocked" [dayConfig]="config" (valueChange)="picks.push($event)" />`,
      {
        imports,
        componentProperties: {
          picks,
          blocked: (date: Date) => date.getDate() === 7,
          config: (day: CckCalendarDay) =>
            day.iso === '2026-12-08' || day.iso === '2026-12-07' ? { unavailable: true } : undefined,
        },
      },
    );
    for (const iso of ['2026-12-07', '2026-12-08']) {
      expect(cell(iso).hasAttribute('data-unavailable')).toBe(true);
      expect(cell(iso).getAttribute('aria-disabled')).toBe('true');
      expect(cell(iso).hasAttribute('disabled')).toBe(false);
    }
    expect(cell('2026-12-09').hasAttribute('data-unavailable')).toBe(false);
    cell('2026-12-05').focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(cell('2026-12-07'));
    await user.keyboard('{Enter}');
    await user.click(cell('2026-12-08'));
    expect(picks).toHaveLength(0);
  });

  it('links the description as hidden text, and gives the tone to no base attribute', async () => {
    const { container } = await render(
      `<cck-calendar defaultFocusedValue="2026-12-05" [dayConfig]="config" aria-label="Holidays" />`,
      {
        imports,
        componentProperties: {
          config: (day: CckCalendarDay) =>
            day.iso === '2026-12-25' ? { tone: 'holiday', description: 'Christmas' } : undefined,
        },
      },
    );
    const button = cell('2026-12-25');
    const described = must(document.getElementById(must(button.getAttribute('aria-describedby'))));
    expect(described.className).toBe('cck-calendar__cell-description');
    expect(described.hasAttribute('hidden')).toBe(true);
    expect(described.textContent).toBe('Christmas');
    expect(button.closest('td')).toBe(described.closest('td'));
    expect(button.getAttribute('data-day-tone')).toBeNull();
    expect(container.querySelector('[data-tone]')).toBeNull();
    expect(cell('2026-12-24').hasAttribute('aria-describedby')).toBe(false);
  });

  it('describes the first and last day of a range', async () => {
    await render(`<cck-range-calendar [value]="range" />`, {
      imports,
      componentProperties: { range: { start: new Date(2026, 11, 5), end: new Date(2026, 11, 7) } },
    });
    const text = (iso: string): string | undefined =>
      document.getElementById(cell(iso).getAttribute('aria-describedby') ?? '')?.textContent;
    expect(text('2026-12-05')).toBe('Start date');
    expect(text('2026-12-07')).toBe('End date');
    expect(cell('2026-12-06').hasAttribute('aria-describedby')).toBe(false);
  });

  it('writes today after mount only', async () => {
    const { container } = await render(`<cck-calendar defaultFocusedValue="2026-12-05" />`, { imports });
    await Promise.resolve();
    // After mount the cell that holds today is marked, once, with aria-current.
    const marked = container.querySelectorAll('[data-today]');
    expect(marked.length).toBeLessThanOrEqual(1);
    expect(container.querySelectorAll('[aria-current="date"]').length).toBe(marked.length);
  });
});
