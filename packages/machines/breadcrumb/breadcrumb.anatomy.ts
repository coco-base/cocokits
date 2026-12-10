import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Breadcrumb anatomy: a named `nav` around an ordered trail of links to the parent pages, the page last. */
export const breadcrumbAnatomy: Anatomy<
  'breadcrumb',
  {
    readonly root: AnatomyPart;
    readonly list: AnatomyPart;
    readonly item: AnatomyPart;
    readonly link: AnatomyPart;
    readonly page: AnatomyPart;
    readonly separator: AnatomyPart;
    readonly ellipsis: AnatomyPart;
  }
> = defineAnatomy({
  block: 'breadcrumb',
  parts: {
    root: {
      name: 'Root',
      description: 'The `nav` landmark. Named by `aria-label`, `aria-labelledby` or else the `labels.root` text.',
    },
    list: { name: 'List', description: 'The ordered trail. Holds items and separators only.' },
    item: {
      name: 'Item',
      description: "One step, an `li`. Holds one link, the page, or the ellipsis with the author's control around it.",
    },
    link: { name: 'Link', description: 'An `a` to a parent page.' },
    page: {
      name: 'Page',
      description: 'The current page as text. It has `aria-current="page"` and takes no focus.',
    },
    separator: {
      name: 'Separator',
      description:
        'The mark between two items, an `li` hidden from assistive technology. Shows its content, else an icon.',
    },
    ellipsis: {
      name: 'Ellipsis',
      description:
        'The mark for pages the author left out, hidden from assistive technology. Shows its content, else an icon.',
    },
  },
});
