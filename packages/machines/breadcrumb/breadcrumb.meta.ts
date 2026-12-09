import type { ComponentMeta } from '@cocokits/shared';

/** Breadcrumb meta: data for tests and docs, never read at runtime. The native elements give every role. */
export const breadcrumbMeta: ComponentMeta<'root' | 'list' | 'item' | 'link' | 'page' | 'separator' | 'ellipsis'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/',
  dataAttrs: { root: [], list: [], item: [], link: [], page: [], separator: [], ellipsis: [] },
  roles: { root: null, list: null, item: null, link: null, page: null, separator: null, ellipsis: null },
  keyboard: [],
  defaultElements: {
    root: 'nav',
    list: 'ol',
    item: 'li',
    link: 'a',
    page: 'span',
    separator: 'li',
    ellipsis: 'span',
  },
  form: 'None: Breadcrumb is navigation, not a form control.',
};
