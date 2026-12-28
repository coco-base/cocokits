import { CckCalendarImports } from '@cocokits/angular/calendar';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';

/** The Calendar and Date picker rows of host-attributes.test.ts. */
export const calendarRows = [
  {
    host: 'cck-calendar',
    imports: CckCalendarImports,
    markup:
      '<cck-calendar aria-label="x" value="v" defaultFocusedValue="2026-12-05" view="year" defaultView="year" min="2026-12-01" max="2026-12-31" firstDayOfWeek="1" weekdayFormat="short" fixedWeeks locale="de-DE" numberOfMonths="2" pagedNavigation autoFocus disabled readonly></cck-calendar>',
    check: [
      'value',
      'defaultfocusedvalue',
      'view',
      'defaultview',
      'min',
      'max',
      'firstdayofweek',
      'weekdayformat',
      'fixedweeks',
      'locale',
      'numberofmonths',
      'pagednavigation',
      'autofocus',
      'disabled',
      'readonly',
    ],
  },
  {
    host: 'cck-range-calendar',
    imports: CckCalendarImports,
    markup: '<cck-range-calendar aria-label="x" allowNonContiguousRanges disabled></cck-range-calendar>',
    check: ['allownoncontiguousranges', 'disabled'],
  },
  {
    host: 'cck-date-picker',
    imports: CckDatePickerImports,
    markup:
      '<cck-date-picker aria-label="x" name="n" form="f" locale="en-US" labels="l" min="2026-01-01" max="2026-12-31" value="v" opened disableClose closePredicate="d" closeOnSelect isDateUnavailable="d" dayConfig="d" defaultFocusedValue="2026-01-01" defaultView="year" numberOfMonths="2" pagedNavigation side="top" align="end" disabled readonly required invalid />',
    check: [
      'name',
      'form',
      'locale',
      'labels',
      'min',
      'max',
      'value',
      'opened',
      'disableclose',
      'closepredicate',
      'closeonselect',
      'isdateunavailable',
      'dayconfig',
      'defaultfocusedvalue',
      'defaultview',
      'numberofmonths',
      'pagednavigation',
      'side',
      'align',
      'disabled',
      'readonly',
      'required',
      'invalid',
    ],
  },
  {
    host: 'cck-date-range-picker',
    imports: CckDatePickerImports,
    markup:
      '<cck-date-range-picker aria-label="x" startName="a" endName="b" separator="to" allowNonContiguousRanges value="v" disabled />',
    check: ['startname', 'endname', 'separator', 'allownoncontiguousranges', 'value', 'disabled'],
  },
];
