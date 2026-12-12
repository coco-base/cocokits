import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { cell, header, must } from './helpers';

const imports = [...CckCalendarImports];

describe('Calendar minView', () => {
  it('shows the month view and never the day view when minView is month', async () => {
    const { container } = await render(`<cck-calendar startAt="2026-12-05" minView="month" aria-label="Month" />`, {
      imports,
    });
    const root = must(container.querySelector('cck-calendar'));
    expect(root.getAttribute('data-view')).toBe('month');
    expect(root.hasAttribute('minview')).toBe(false);
  });

  it('a click on a month sets the first day of it, keeps the view and writes selected', async () => {
    const selected = signal<Date | null>(new Date(2026, 5, 20, 13, 45));
    const { container } = await render(`<cck-calendar [(selected)]="selected" minView="month" aria-label="Month" />`, {
      imports,
      componentProperties: { selected },
    });
    await userEvent.click(cell('2026-12-01', container));
    expect(selected()).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('month');
  });

  it('a click on a year with minView year sets January first and the view trigger does nothing', async () => {
    const selected = signal<Date | null>(null);
    const { container } = await render(
      `<cck-calendar [(selected)]="selected" startAt="2026-12-05" minView="year" aria-label="Year" />`,
      { imports, componentProperties: { selected } },
    );
    const root = must(container.querySelector('cck-calendar'));
    expect(root.getAttribute('data-view')).toBe('year');
    const trigger = header('view-trigger', container);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger);
    expect(root.getAttribute('data-view')).toBe('year');
    await userEvent.click(cell('2024-01-01', container));
    expect(selected()).toEqual(new Date(2024, 0, 1));
    expect(root.getAttribute('data-view')).toBe('year');
  });

  it('a parent view smaller than minView is shown as minView and not written back', async () => {
    const view = signal<'day' | 'month' | 'year'>('day');
    const { container } = await render(
      `<cck-calendar [(view)]="view" startAt="2026-12-05" minView="month" aria-label="Month" />`,
      { imports, componentProperties: { view } },
    );
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('month');
    expect(view()).toBe('day');
  });

  it('keeps the day view by default', async () => {
    const { container } = await render(`<cck-calendar startAt="2026-12-05" aria-label="Day" />`, { imports });
    expect(must(container.querySelector('cck-calendar')).getAttribute('data-view')).toBe('day');
  });
});
