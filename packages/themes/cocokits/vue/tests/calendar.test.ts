// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import type { CalendarCellState } from '@cocokits/vue/calendar';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarRoot,
  RangeCalendarRoot,
  type CalendarDayTone,
} from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const { dayTone } = cocokitsThemeConfig.components.calendar;
const cell = (iso: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-value="${iso}"]`);
  if (!element) throw new Error(`no cell ${iso}`);
  return element;
};
const buttons = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('button[data-value]')];

/** A calendar composed from its parts, with the themed day button. */
const composed = (tone?: CalendarDayTone | null, attrs: Record<string, unknown> = {}) =>
  h(CalendarRoot, { defaultFocusedValue: '2026-12-05', 'aria-label': 'Calendar' }, () =>
    h(CalendarGrid, null, () =>
      h(CalendarGridBody, null, () => h(CalendarCell, null, () => h(CalendarCellTrigger, { dayTone: tone, ...attrs }))),
    ),
  );

describe('themed CalendarCellTrigger', () => {
  it('has a dayTone option on the cell trigger with the holiday tone and no default', () => {
    expect(dayTone.attrName).toBe('day-tone');
    expect(dayTone.values).toEqual(['holiday']);
    expect(dayTone.default).toBeNull();
    expect(dayTone.partNames).toEqual(['cellTrigger']);
  });

  it('renders no attribute by default, and shows the day number', () => {
    render(themed(() => composed()));
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
    expect(cell('2026-12-05').textContent).toBe('5');
  });

  it.each(dayTone.values)('renders data-day-tone=%s on every day button', (value) => {
    render(themed(() => composed(value)));
    expect(buttons().length).toBeGreaterThan(28);
    for (const button of buttons()) expect(button.getAttribute('data-day-tone')).toBe(value);
  });

  it('removes the attribute with null, and follows a changed prop', async () => {
    const tone = ref<CalendarDayTone | null | undefined>('holiday');
    render(
      themed(() =>
        h(CalendarRoot, { defaultFocusedValue: '2026-12-05', 'aria-label': 'Calendar' }, () =>
          h(CalendarGrid, null, () =>
            h(CalendarGridBody, null, () =>
              h(CalendarCell, null, () => h(CalendarCellTrigger, { dayTone: tone.value })),
            ),
          ),
        ),
      ),
    );
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
    tone.value = null;
    await nextTick();
    expect(cell('2026-12-05').hasAttribute('data-day-tone')).toBe(false);
  });

  it('keeps the slot, the class and the native attributes of the base button', () => {
    render(
      themed(() =>
        h(CalendarRoot, { defaultFocusedValue: '2026-12-05', 'aria-label': 'Calendar' }, () =>
          h(CalendarGrid, null, () =>
            h(CalendarGridBody, null, () =>
              h(CalendarCell, null, () =>
                h(
                  CalendarCellTrigger,
                  { dayTone: 'holiday', class: 'mine', 'data-testid': 'day' },
                  { default: (c: CalendarCellState) => `<${c.text}>` },
                ),
              ),
            ),
          ),
        ),
      ),
    );
    const button = cell('2026-12-05');
    expect(button.textContent).toBe('<5>');
    expect(button.classList.contains('mine')).toBe(true);
    expect(button.classList.contains('cck-calendar__cell-trigger')).toBe(true);
    expect(button.getAttribute('data-testid')).toBe('day');
    expect(button.getAttribute('type')).toBe('button');
  });

  it('works in the Range calendar too', () => {
    render(
      themed(() =>
        h(RangeCalendarRoot, { defaultFocusedValue: '2026-12-05', 'aria-label': 'Range' }, () =>
          h(CalendarGrid, null, () =>
            h(CalendarGridBody, null, () =>
              h(CalendarCell, null, () => h(CalendarCellTrigger, { dayTone: 'holiday' })),
            ),
          ),
        ),
      ),
    );
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
    expect(document.querySelector('[aria-multiselectable="true"]')).not.toBeNull();
  });

  it('renders the tone of the day config in the default layout', () => {
    render(
      themed(() =>
        h(CalendarRoot, {
          defaultFocusedValue: '2026-12-05',
          'aria-label': 'Calendar',
          dayConfig: (day: { iso: string }) => (day.iso === '2026-12-25' ? { tone: 'holiday' } : undefined),
        }),
      ),
    );
    expect(cell('2026-12-25').getAttribute('data-day-tone')).toBe('holiday');
    expect(cell('2026-12-24').hasAttribute('data-day-tone')).toBe(false);
  });

  it('lets a ThemeProvider override win over the default', () => {
    render(themed(() => composed(), { calendar: { dayTone: 'holiday' } }));
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
  });

  it('renders no theme data-* without a ThemeProvider', () => {
    render({ render: () => composed('holiday') });
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });
});
