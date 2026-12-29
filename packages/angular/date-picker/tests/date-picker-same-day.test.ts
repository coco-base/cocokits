import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendar } from '@cocokits/angular/calendar';
import { CckDatePickerImports, type DatePickerOpenChangeDetails } from '../index';
import { content, dayButton, frames, must, root, segment, shown, stubOverlayApis, trigger } from './fixtures';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const day = new Date(2026, 11, 5, 9, 30);

/** Opens the picker and forgets the report of the opening. */
async function open(attrs = '', mayClose = true) {
  const user = userEvent.setup();
  const [onValue, onOpened] = [vi.fn(), vi.fn()];
  const ask = vi.fn<(details: DatePickerOpenChangeDetails) => boolean>(() => mayClose);
  await render(
    `<cck-date-picker aria-label="Visit" locale="en-US" [value]="day" (valueChange)="onValue($event)"
      (valueChangeDetails)="onValue($event)" (openedChange)="onOpened($event)" [closePredicate]="ask"
      [isDateUnavailable]="isDateUnavailable" ${attrs} />`,
    {
      imports: [...CckDatePickerImports],
      componentProperties: {
        day,
        onValue,
        onOpened,
        ask,
        isDateUnavailable: attrs.includes('data-blocked') ? (date: Date) => date.getDate() === 5 : undefined,
      },
    },
  );
  await user.click(trigger());
  await frames();
  onOpened.mockClear();
  const asked = (): unknown => ask.mock.calls.map(([{ reason, event }]) => [reason, event?.type]);
  return { user, onValue, onOpened, asked };
}

const cell = (text: string): HTMLElement =>
  must(
    [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
      (element) => element.textContent.trim() === text,
    ),
  );

describe('Date picker, a pick of the day that is selected already', () => {
  it.each(['click', '{Enter}', '{ArrowRight}{ArrowLeft} '])(
    'closes the popup and reports no value, by %s',
    async (by) => {
      const { user, onValue, onOpened, asked } = await open();
      if (by === 'click') await user.click(dayButton('2026-12-05'));
      else await user.keyboard(by);
      await frames();
      expect(onOpened.mock.calls).toEqual([[false]]);
      expect(asked()).toEqual([['select', 'click']]);
      expect(onValue).not.toHaveBeenCalled();
      expect(content()).toBeNull();
      expect(root().contains(document.activeElement)).toBe(true);
      expect(root().hasAttribute('data-dirty')).toBe(false);
    },
  );

  it.each([
    ['month', 'Dec'],
    ['year', '2026'],
  ])('closes the popup for the same %s, the smallest view', async (minView, text) => {
    const { user, onValue, onOpened } = await open(`minView="${minView}" defaultView="${minView}"`);
    await user.click(cell(text));
    await frames();
    expect(onOpened.mock.calls).toEqual([[false]]);
    expect(onValue).not.toHaveBeenCalled();
  });

  it('keeps the popup open for a month that only opens its days', async () => {
    const { user, onOpened, asked } = await open('defaultView="month"');
    await user.click(cell('Dec'));
    await frames();
    expect(asked()).toEqual([]);
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it.each([
    ['closeOnSelect is off', '[closeOnSelect]="false"'],
    ['the day is unavailable now', 'data-blocked'],
  ])('stays open when %s', async (_name, attrs) => {
    const { user, onOpened, asked } = await open(attrs);
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(asked()).toEqual([]);
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('stays open when the app refuses the close, and asks it once', async () => {
    const { user, onOpened, asked } = await open('', false);
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(asked()).toEqual([['select', 'click']]);
    expect(onOpened).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
  });

  it('shows the day again in a half-cleared field', async () => {
    const { user } = await open();
    await user.keyboard('{Escape}');
    await frames();
    segment('day').focus();
    await user.keyboard('{Backspace}');
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-05'));
    await frames();
    expect(content()).toBeNull();
    expect(shown()).toEqual(['12', '5', '2026']);
  });
});

describe('Calendar, a pick of the day that is selected already', () => {
  it('reports nothing on its own', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    await render(
      `<cck-calendar aria-label="Day" locale="en-US" [value]="day" (valueChange)="onValue($event)"
        (valueChangeDetails)="onValue($event)" />`,
      { imports: [CckCalendar], componentProperties: { day, onValue } },
    );
    await user.click(dayButton('2026-12-05'));
    expect(onValue).not.toHaveBeenCalled();
  });
});
