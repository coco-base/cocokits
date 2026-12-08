import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** The part names of the calendar, in anatomy order. */
export type CalendarPartName =
  | 'root'
  | 'header'
  | 'prevTrigger'
  | 'nextTrigger'
  | 'viewTrigger'
  | 'viewTriggerIcon'
  | 'heading'
  | 'announcement'
  | 'grid'
  | 'gridHead'
  | 'gridBody'
  | 'gridRow'
  | 'headCell'
  | 'cell'
  | 'cellTrigger'
  | 'cellDescription';

/** Calendar anatomy: a root with a header, then one grid per visible month (or one month or year grid). */
export const calendarAnatomy: Anatomy<'calendar', Readonly<Record<CalendarPartName, AnatomyPart>>> = defineAnatomy({
  block: 'calendar',
  parts: {
    root: {
      name: 'Root',
      description:
        'The `group` that holds the header and the grids. It renders the shown view, `disabled` and `readonly` as `data-*`.',
    },
    header: { name: 'Header', description: 'Holds the previous, view and next buttons.' },
    prevTrigger: {
      name: 'Previous trigger',
      description: 'A `button` that shows the previous month, year or page of years. Its name depends on the view.',
    },
    nextTrigger: {
      name: 'Next trigger',
      description: 'A `button` that shows the next month, year or page of years. Its name depends on the view.',
    },
    viewTrigger: {
      name: 'View trigger',
      description:
        'A `button` that holds the heading and its icon. In the day view it opens the year view; in the others it returns to the day view.',
    },
    viewTriggerIcon: { name: 'View trigger icon', description: 'The decorative icon of the view trigger.' },
    heading: {
      name: 'Heading',
      description: 'The visible text of what is shown, such as "December 2026". Its id names the single grid.',
    },
    announcement: {
      name: 'Announcement',
      description:
        'The live text: a visually hidden polite live region with the heading text, outside every button. The root renders it; the author never writes it.',
    },
    grid: {
      name: 'Grid',
      description:
        'A `table` with role `grid`: one per visible month in the day view, one in the month and year views.',
    },
    gridHead: { name: 'Grid head', description: 'The `thead` with the weekday names. Day view only.' },
    gridBody: { name: 'Grid body', description: 'The `tbody` that holds the rows of cells.' },
    gridRow: {
      name: 'Grid row',
      description: 'A `tr`. The grid head and body render it; the author never writes it.',
    },
    headCell: { name: 'Head cell', description: 'A `th` with the name of one weekday.' },
    cell: { name: 'Cell', description: 'A `td` with role `gridcell` that holds one day, month or year.' },
    cellTrigger: {
      name: 'Cell trigger',
      description: 'The `button` of one day, month or year. It is the focus stop and the click target.',
    },
    cellDescription: {
      name: 'Cell description',
      description:
        'Hidden text of a cell that has one: the day config description, "Start date" or "End date". The cell renders it.',
    },
  },
});
