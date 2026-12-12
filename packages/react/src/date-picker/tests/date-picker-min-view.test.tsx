// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatePickerRootProps } from '../index';
import { content, frames, Picker, root, segment, shown, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const values: (Date | null)[] = [];

function Controlled(props: Partial<DatePickerRootProps> & { readonly start: Date | null }): ReactElement {
  const [value, setValue] = useState<Date | null>(props.start);
  return (
    <Picker
      {...props}
      value={value}
      onValueChange={(next) => {
        values.push(next);
        setValue(next);
      }}
    />
  );
}

describe('DatePicker minView', () => {
  beforeEach(() => {
    values.length = 0;
  });

  it('shows year and month segments with month, and the year alone with year', () => {
    render(<Picker minView="month" value={new Date(2026, 11, 20, 9, 30)} />);
    expect(shown()).toEqual(['12', '2026']);
    expect(root().hasAttribute('minview')).toBe(false);
    cleanup();
    render(<Picker minView="year" value={new Date(2026, 11, 20)} />);
    expect(shown()).toEqual(['2026']);
  });

  it('shows the day segments with no minView', () => {
    render(<Picker value={new Date(2026, 11, 20)} />);
    expect(shown()).toEqual(['12', '20', '2026']);
  });

  it('a typed month reports the first day and keeps the time of the old value', async () => {
    render(<Controlled minView="month" start={new Date(2026, 10, 20, 9, 30)} />);
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(values.at(-1)).toEqual(new Date(2026, 11, 1, 9, 30));
  });

  it('a typed month starting before min reports min', async () => {
    render(<Controlled minView="month" min="2026-12-15" start={new Date(2026, 10, 20, 9, 30)} />);
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(values.at(-1)).toEqual(new Date(2026, 11, 15, 9, 30));
  });

  it('a typed year reports January first', async () => {
    render(<Controlled minView="year" start={new Date(2026, 5, 20, 9, 30)} />);
    await userEvent.setup().click(segment('year'));
    await userEvent.keyboard('2028');
    expect(values.at(-1)).toEqual(new Date(2028, 0, 1, 9, 30));
  });

  it('opens the calendar in the month view, and a month pick sets the value and closes', async () => {
    const user = userEvent.setup();
    render(<Controlled minView="month" start={new Date(2026, 5, 20, 13, 45)} />);
    await user.click(trigger());
    await frames();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('month');
    const march = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
      (cell) => cell.textContent === 'Mar',
    );
    if (march === undefined) throw new Error('Expected the March cell.');
    await user.click(march);
    await frames();
    expect(values.at(-1)).toEqual(new Date(2026, 2, 1, 13, 45));
    expect(content()).toBeNull();
  });

  it('never opens finer than minView, even with defaultView day', async () => {
    const user = userEvent.setup();
    render(<Picker minView="year" defaultView="day" />);
    await user.click(trigger());
    await frames();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('year');
  });

  it('keeps the day view by default', async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(trigger());
    await frames();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('day');
  });

  it('a value from code is shown by its month and is not changed', () => {
    render(<Controlled minView="month" start={new Date(2026, 11, 20, 9, 30)} />);
    expect(shown()).toEqual(['12', '2026']);
    expect(values).toEqual([]);
  });
});
