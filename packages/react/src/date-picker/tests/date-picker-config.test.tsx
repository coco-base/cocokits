// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { CalendarConfigProvider } from '../../calendar';
import { DateFieldConfigProvider } from '../../date-field';
import { DatePicker, DatePickerConfigProvider, type DatePickerConfig } from '../index';
import { content, dayButton, frames, Picker, shown, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Levels {
  readonly app?: DatePickerConfig;
  readonly outer?: DatePickerConfig;
  readonly nearest?: DatePickerConfig;
  readonly instance?: Parameters<typeof Picker>[0];
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider datePicker={levels.app} locale="en-US">
      <DatePickerConfigProvider {...levels.outer}>
        <DatePickerConfigProvider {...levels.nearest}>
          <Picker locale={undefined} defaultValue="2026-12-05" {...levels.instance} />
        </DatePickerConfigProvider>
      </DatePickerConfigProvider>
    </ConfigProvider>
  );
}

const picked = async (): Promise<boolean> => {
  const user = userEvent.setup();
  await user.click(trigger());
  await frames();
  await user.click(dayButton('2026-12-10'));
  await frames();
  return content() === null;
};

describe('DatePicker config', () => {
  it('closeOnSelect comes from each level, the nearest first, and the instance wins', async () => {
    render(<Tree levels={{}} />);
    expect(await picked()).toBe(true);
    cleanup();
    render(<Tree levels={{ app: { closeOnSelect: false } }} />);
    expect(await picked()).toBe(false);
    cleanup();
    render(<Tree levels={{ app: { closeOnSelect: false }, outer: { closeOnSelect: true } }} />);
    expect(await picked()).toBe(true);
    cleanup();
    render(<Tree levels={{ outer: { closeOnSelect: true }, nearest: { closeOnSelect: false } }} />);
    expect(await picked()).toBe(false);
    cleanup();
    render(<Tree levels={{ nearest: { closeOnSelect: false }, instance: { closeOnSelect: true } }} />);
    expect(await picked()).toBe(true);
  });

  it('labels merge one text at a time over the levels', () => {
    render(
      <Tree
        levels={{
          app: { labels: { openCalendar: 'App open', calendar: 'App calendar' } },
          outer: { labels: { openCalendar: 'Outer open' } },
          instance: { labels: { calendar: 'Instance calendar' } },
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Outer open' })).toBeTruthy();
  });

  it('names the popup by the merged label', async () => {
    const user = userEvent.setup();
    render(<Tree levels={{ app: { labels: { calendar: 'Pick a day' } } }} />);
    await user.click(trigger());
    expect(screen.getByRole('dialog', { name: 'Pick a day' })).toBeTruthy();
  });

  it('gives the calendar config to the inner calendar and the date field config to the segments', async () => {
    const user = userEvent.setup();
    render(
      <ConfigProvider locale="en-US">
        <DateFieldConfigProvider labels={{ yearPlaceholder: 'jjjj' }}>
          <CalendarConfigProvider firstDayOfWeek={1}>
            <Picker />
          </CalendarConfigProvider>
        </DateFieldConfigProvider>
      </ConfigProvider>,
    );
    expect(shown()).toEqual(['mm', 'dd', 'jjjj']);
    await user.click(trigger());
    const heads = [...document.querySelectorAll('.cck-calendar__head-cell')].map(
      (cell) => cell.getAttribute('aria-label') ?? cell.textContent,
    );
    // Narrow weekday names: the week starts on Monday, not on Sunday.
    expect(heads[0]).toBe('M');
  });

  it('wins with the dayConfig of the picker over the one of the Calendar config', async () => {
    const user = userEvent.setup();
    render(
      <CalendarConfigProvider dayConfig={(day) => (day.iso === '2026-12-09' ? { unavailable: true } : undefined)}>
        <Picker
          locale="en-US"
          defaultValue="2026-12-05"
          dayConfig={(day) => (day.iso === '2026-12-11' ? { unavailable: true } : undefined)}
        />
      </CalendarConfigProvider>,
    );
    await user.click(trigger());
    const unavailable = (iso: string): boolean =>
      dayButton(iso).hasAttribute('data-unavailable') || dayButton(iso).closest('[data-unavailable]') !== null;
    expect(unavailable('2026-12-11')).toBe(true);
    expect(unavailable('2026-12-09')).toBe(false);
  });

  it('lets the own aria-label of the trigger and the popup win over labels, and takes labels again without it', async () => {
    const user = userEvent.setup();
    const view = (own: string | undefined): ReactElement => (
      <Picker labels={{ openCalendar: 'Open it', calendar: 'Days' }}>
        <DatePicker.Trigger aria-label={own} />
        <DatePicker.Content aria-label={own} />
      </Picker>
    );
    const names = (): (string | null | undefined)[] =>
      [document.querySelector('.cck-date-picker__trigger'), content()].map((element) =>
        element?.getAttribute('aria-label'),
      );
    const { rerender } = render(view('own'));
    await user.click(screen.getByRole('button', { name: 'own' }));
    expect(names()).toEqual(['own', 'own']);
    rerender(view('changed'));
    expect(names()).toEqual(['changed', 'changed']);
    rerender(view(undefined));
    expect(names()).toEqual(['Open it', 'Days']);
    rerender(view(''));
    expect(names()).toEqual(['Open it', 'Days']);
  });
});
