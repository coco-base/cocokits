// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Calendar, RangeCalendar, type CalendarDayTone } from '../src/index';
import { html, themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components.calendar;
const cell = (iso: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-value="${iso}"]`);
  if (!element) throw new Error(`no cell ${iso}`);
  return element;
};
const holiday = (day: { iso: string }) => (day.iso === '2026-12-25' ? { tone: 'holiday' } : undefined);

const composed = (dayTone?: CalendarDayTone | null): ReactElement => (
  <Calendar.Root defaultFocusedValue="2026-12-05" aria-label="Calendar">
    <Calendar.Header>
      <Calendar.PrevTrigger />
      <Calendar.ViewTrigger />
      <Calendar.NextTrigger />
    </Calendar.Header>
    <Calendar.Grid>
      <Calendar.GridHead>
        <Calendar.HeadCell />
      </Calendar.GridHead>
      <Calendar.GridBody>
        <Calendar.Cell>
          <Calendar.CellTrigger dayTone={dayTone} />
        </Calendar.Cell>
      </Calendar.GridBody>
    </Calendar.Grid>
  </Calendar.Root>
);

describe('themed Calendar and RangeCalendar day button', () => {
  it('has a dayTone option on the cell trigger with the holiday tone and no default', () => {
    expect(options.dayTone.attrName).toBe('day-tone');
    expect(options.dayTone.values).toEqual(['holiday']);
    expect(options.dayTone.default).toBeNull();
    expect(options.dayTone.partNames).toEqual(['cellTrigger']);
  });

  it('renders no attribute by default', () => {
    render(themed(composed()));
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });

  it.each(options.dayTone.values)('renders data-day-tone=%s on every day button, and no other part', (value) => {
    render(themed(composed(value)));
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe(value);
    expect(cell('2026-12-06').getAttribute('data-day-tone')).toBe(value);
    expect(document.querySelectorAll('[data-day-tone]').length).toBe(
      document.querySelectorAll('button[data-value]').length,
    );
  });

  it('removes the attribute with null', () => {
    render(themed(composed(null)));
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });

  it('renders the tone of the day config in the default layout', () => {
    render(themed(<Calendar.Root defaultFocusedValue="2026-12-05" dayConfig={holiday} aria-label="Calendar" />));
    expect(cell('2026-12-25').getAttribute('data-day-tone')).toBe('holiday');
    expect(cell('2026-12-24').hasAttribute('data-day-tone')).toBe(false);
  });

  it('works in the Range calendar the same way', () => {
    render(
      themed(
        <RangeCalendar.Root defaultFocusedValue="2026-12-05" aria-label="Range">
          <Calendar.Grid>
            <Calendar.GridBody>
              <Calendar.Cell>
                <Calendar.CellTrigger dayTone="holiday" />
              </Calendar.Cell>
            </Calendar.GridBody>
          </Calendar.Grid>
        </RangeCalendar.Root>,
      ),
    );
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
    expect(screen.getByRole('grid').getAttribute('aria-multiselectable')).toBe('true');
  });

  it('forwards the ref and the props to the base button, and keeps its behaviour', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      themed(
        <Calendar.Root defaultFocusedValue="2026-12-05" aria-label="Calendar">
          <Calendar.Grid>
            <Calendar.GridBody>
              <Calendar.Cell>
                <Calendar.CellTrigger ref={ref} dayTone="holiday" className="mine" />
              </Calendar.Cell>
            </Calendar.GridBody>
          </Calendar.Grid>
        </Calendar.Root>,
      ),
    );
    expect(ref.current).toBe([...document.querySelectorAll('button[data-value]')].at(-1));
    expect(ref.current?.hasAttribute('data-day-tone')).toBe(true);
    expect(ref.current?.type).toBe('button');
    expect(ref.current?.classList.contains('mine')).toBe(true);
    expect(ref.current?.classList.contains('cck-calendar__cell-trigger')).toBe(true);
  });

  it('lets a ThemeProvider override win over the default', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ calendar: { dayTone: 'holiday' } }}>
        {composed()}
      </ThemeProvider>,
    );
    expect(cell('2026-12-05').getAttribute('data-day-tone')).toBe('holiday');
  });

  it('renders no theme data-* without a ThemeProvider', () => {
    render(composed('holiday'));
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(0);
  });

  it('renders the same on the server, with no day tone by default', () => {
    expect(html(composed())).not.toContain('data-day-tone');
    expect(html(composed('holiday'))).toContain('data-day-tone="holiday"');
  });
});

describe('the themed RangeCalendar namespace', () => {
  it('holds only Root', () => {
    expect(Object.keys(RangeCalendar)).toEqual(['Root']);
    // @ts-expect-error The parts inside a Range calendar are the Calendar parts.
    expect(RangeCalendar.CellTrigger).toBeUndefined();
  });
});
