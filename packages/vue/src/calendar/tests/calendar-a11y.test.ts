// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { nextTick, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { calendarMeta } from '@cocokits/machines/calendar';
import { mountView } from '../../internal/tests/mount-helpers';
import { example, next, query, rangeExample } from './fixtures';

afterEach(cleanup);

describe('Calendar accessibility (axe)', () => {
  it.each<[string, () => VNode]>([
    ['one month with a value', () => example({ defaultValue: new Date(2026, 11, 9) })],
    ['two months', () => example({ numberOfMonths: 2 })],
    ['the month view', () => example({ defaultView: 'month' })],
    ['the year view', () => example({ defaultView: 'year' })],
    ['a range of two months', () => rangeExample({ numberOfMonths: 2 })],
    ['a disabled calendar', () => example({ disabled: true, modelValue: new Date(2026, 11, 9) })],
    ['a read-only calendar', () => example({ readonly: true })],
  ])('has no violations: %s', async (_name, ui) => {
    const { container } = mountView(ui);
    await nextTick();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('names the group and the grid by the heading, and the buttons by their label', () => {
    mountView(() => example());
    expect(screen.getByRole('group', { name: 'Appointment date' })).toBeTruthy();
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'December 2026, choose month and year' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sunday, December 6, 2026' })).toBeTruthy();
  });

  it('names a month button by the month it shows and the year', () => {
    mountView(() => example({ defaultView: 'month' }));
    expect(screen.getByRole('button', { name: 'Dec 2026' })).toBeTruthy();
  });

  it('keeps the live text outside every button and changes it with the heading', async () => {
    mountView(() => example());
    const live = query('[aria-live]');
    for (let node: HTMLElement | null = live; node !== null; node = node.parentElement) {
      expect(node.tagName).not.toBe('BUTTON');
    }
    expect(query('.cck-calendar__view-trigger').contains(live)).toBe(false);
    expect(live.textContent).toBe('December 2026');
    await userEvent.click(next());
    expect(live.textContent).toBe('January 2027');
  });

  it('follows the APG date picker grid and says so in the meta', () => {
    expect(calendarMeta.roles).toMatchObject({ root: 'group', grid: 'grid', cell: 'gridcell' });
    expect(calendarMeta.apg).toContain('/patterns/dialog-modal/examples/datepicker-dialog/');
  });
});
