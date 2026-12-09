import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/**
 * Table anatomy: a native `table` the author writes. An optional container wraps the root; the root holds a caption,
 * header, body and footer rows. A header cell can hold a sort trigger (it ends with the sort indicator); a row can hold
 * an expand trigger and has a detail row.
 */
export const tableAnatomy: Anatomy<
  'table',
  {
    readonly container: AnatomyPart;
    readonly root: AnatomyPart;
    readonly caption: AnatomyPart;
    readonly header: AnatomyPart;
    readonly headerRow: AnatomyPart;
    readonly headerCell: AnatomyPart;
    readonly sortTrigger: AnatomyPart;
    readonly sortIndicator: AnatomyPart;
    readonly body: AnatomyPart;
    readonly row: AnatomyPart;
    readonly rowHeaderCell: AnatomyPart;
    readonly cell: AnatomyPart;
    readonly expandTrigger: AnatomyPart;
    readonly detailRow: AnatomyPart;
    readonly detailCell: AnatomyPart;
    readonly emptyRow: AnatomyPart;
    readonly emptyCell: AnatomyPart;
    readonly footer: AnatomyPart;
    readonly footerRow: AnatomyPart;
    readonly footerCell: AnatomyPart;
  }
> = defineAnatomy({
  block: 'table',
  parts: {
    container: {
      name: 'Container',
      description:
        'Optional box around the root: the scroll area and, in a theme, the border. It has no role and needs no state.',
    },
    root: {
      name: 'Root',
      description:
        'The `table`. It holds the sort and the expanded values. A caption, `aria-label` or `aria-labelledby` names it.',
    },
    caption: { name: 'Caption', description: 'The `caption`: the name of the table and the place for a sort hint.' },
    header: { name: 'Header', description: 'The `thead`.' },
    headerRow: {
      name: 'Header row',
      description: 'A `tr` of the header. Several are allowed, for grouped headers with `colspan`.',
    },
    headerCell: {
      name: 'Header cell',
      description:
        'A `th` with `scope="col"`. While its `column` is the sorted one it has `aria-sort` and the sort direction.',
    },
    sortTrigger: {
      name: 'Sort trigger',
      description:
        'A native `button` in a header cell that has a `column`. Its content is the header text; a click sorts by the column.',
    },
    sortIndicator: {
      name: 'Sort indicator',
      description:
        "Decorative: the sort direction affordance; holds the theme's icon. It is the last child of the sort trigger and " +
        'is always rendered.',
    },
    body: { name: 'Body', description: 'A `tbody`. Several are allowed.' },
    row: {
      name: 'Row',
      description: 'A `tr` of a body. It renders the selected, expanded and disabled facts and the row description.',
    },
    rowHeaderCell: { name: 'Row header cell', description: 'A `th` with `scope="row"`: the cell that names its row.' },
    cell: { name: 'Cell', description: 'A `td`.' },
    expandTrigger: {
      name: 'Expand trigger',
      description:
        'A native `button` in a row that has a `value`. A click shows or hides the detail row of the same `value`.',
    },
    detailRow: {
      name: 'Detail row',
      description: 'A `tr` that belongs to the row of the same `value`. It is `hidden` while collapsed.',
    },
    detailCell: { name: 'Detail cell', description: 'A `td` of the detail row; the author sets `colspan`.' },
    emptyRow: { name: 'Empty row', description: 'A `tr` the author renders when there are no rows.' },
    emptyCell: { name: 'Empty cell', description: 'A `td` of the empty row; the author sets `colspan`.' },
    footer: { name: 'Footer', description: 'The `tfoot`.' },
    footerRow: { name: 'Footer row', description: 'A `tr` of the footer.' },
    footerCell: { name: 'Footer cell', description: 'A `td` of the footer.' },
  },
});
