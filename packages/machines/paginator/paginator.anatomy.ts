import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Paginator anatomy: a page-size control, a range label and a `nav` with the page controls and numbered items. */
export const paginatorAnatomy: Anatomy<
  'paginator',
  {
    readonly root: AnatomyPart;
    readonly pageSizeLabel: AnatomyPart;
    readonly pageSize: AnatomyPart;
    readonly rangeLabel: AnatomyPart;
    readonly controls: AnatomyPart;
    readonly first: AnatomyPart;
    readonly previous: AnatomyPart;
    readonly list: AnatomyPart;
    readonly item: AnatomyPart;
    readonly ellipsis: AnatomyPart;
    readonly next: AnatomyPart;
    readonly last: AnatomyPart;
  }
> = defineAnatomy({
  block: 'paginator',
  parts: {
    root: {
      name: 'Root',
      description: 'The wrapper. It has no role. `data-disabled` while the paginator is disabled.',
    },
    pageSizeLabel: {
      name: 'Page size label',
      description: 'The visible text of the page-size control, hidden from assistive technology. It takes no children.',
    },
    pageSize: {
      name: 'Page size',
      description:
        'Holds the Select that picks the page size, or the size as plain text when there are fewer than two ' +
        'options. The Select is named by an `aria-label`.',
    },
    rangeLabel: {
      name: 'Range label',
      description: 'The shown range, for example "1–10 of 237". A polite status, so a change is announced.',
    },
    controls: {
      name: 'Controls',
      description: 'The `nav` landmark that holds the page controls and the items. It is named by `aria-label`.',
    },
    first: { name: 'First', description: 'A button that goes to the first page.' },
    previous: { name: 'Previous', description: 'A button that goes to the previous page.' },
    list: { name: 'List', description: 'Holds the page items and the ellipses.' },
    item: {
      name: 'Item',
      description: 'A button that goes to one page. The current page has `aria-current="page"` and `data-current`.',
    },
    ellipsis: { name: 'Ellipsis', description: 'Decorative "…" where pages are skipped.' },
    next: { name: 'Next', description: 'A button that goes to the next page.' },
    last: { name: 'Last', description: 'A button that goes to the last page.' },
  },
});
