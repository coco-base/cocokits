// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { view as mountable } from '../../internal/tests/mount-helpers';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';
import { CalendarRoot, RangeCalendarRoot } from '../index';

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const STOP = '.cck-calendar__cell-trigger[tabindex="0"]';
const MARCH_10 = new Date(2026, 2, 10);

/** `after` is the cell with the focus after Enter: a month and a year open the finer view. */
const rows = [
  { view: 'day', months: 1, from: MARCH_10, key: 'ArrowRight', to: '2026-03-11', after: '2026-03-11' },
  { view: 'day', months: 1, from: MARCH_10, key: 'PageDown', to: '2026-04-10', after: '2026-04-10' },
  { view: 'day', months: 2, from: new Date(2026, 2, 31), key: 'ArrowRight', to: '2026-04-01', after: '2026-04-01' },
  { view: 'day', months: 2, from: MARCH_10, key: 'PageDown', to: '2026-04-10', after: '2026-04-10' },
  { view: 'month', months: 1, from: MARCH_10, key: 'ArrowRight', to: '2026-04-01', after: '2026-04-10' },
  { view: 'month', months: 1, from: MARCH_10, key: 'PageDown', to: '2027-03-01', after: '2027-03-10' },
  { view: 'year', months: 1, from: MARCH_10, key: 'ArrowRight', to: '2027-01-01', after: '2027-03-01' },
] as const;

/** The date of the cell with the focus, which must be the one tab stop. */
const focusedStop = (place: Place): string | null => {
  expect(place.activeElement).toBe(findIn(place, STOP));
  return findIn(place, STOP).getAttribute('data-value');
};

describe.each(PLACES)('the focus of a calendar, in $modes', ({ modes }) => {
  describe.each([{ name: 'Calendar' }, { name: 'RangeCalendar' }])('$name', ({ name }) => {
    it.each(rows)('$key in the $view view, $months months', async ({ view, months, from, key, to, after }) => {
      const container = containerIn(modes);
      const place = container.getRootNode() as Place;
      const props = {
        'aria-label': 'Date',
        locale: 'en-US',
        defaultFocusedValue: from,
        defaultView: view,
        numberOfMonths: months,
      };
      render(
        mountable(() => (name === 'Calendar' ? h(CalendarRoot, props) : h(RangeCalendarRoot, props))),
        { container },
      );
      findIn(place, STOP).focus();
      await fireEvent.keyDown(findIn(place, STOP), { key });
      await settle();
      expect(focusedStop(place)).toBe(to);
      // Enter on a button is a native click.
      await fireEvent.click(findIn(place, STOP));
      await settle();
      expect(focusedStop(place)).toBe(after);
      if (view === 'day') expect(findIn(place, STOP).hasAttribute('data-selected')).toBe(true);
    });
  });
});
