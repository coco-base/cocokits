import type { ComponentMeta } from '@cocokits/shared';

/**
 * Paginator meta: data for tests and docs, never read at runtime. The APG has no pagination pattern; the roles
 * come from HTML and ARIA 1.2: a named `nav`, native buttons, `aria-current="page"` on the current item.
 */
export const paginatorMeta: ComponentMeta<
  | 'root'
  | 'pageSizeLabel'
  | 'pageSize'
  | 'rangeLabel'
  | 'controls'
  | 'first'
  | 'previous'
  | 'list'
  | 'item'
  | 'ellipsis'
  | 'next'
  | 'last'
> = {
  dataAttrs: {
    root: ['data-disabled'],
    pageSizeLabel: [],
    pageSize: [],
    rangeLabel: [],
    controls: [],
    first: ['data-disabled'],
    previous: ['data-disabled'],
    list: [],
    item: ['data-current', 'data-disabled'],
    ellipsis: [],
    next: ['data-disabled'],
    last: ['data-disabled'],
  },
  dataAttrDetails: {
    'data-disabled': {
      setWhen:
        'The paginator is disabled, or (a control) the control cannot move: first and previous on the first page, ' +
        'next and last on the last page. The element stays focusable and has `aria-disabled="true"`.',
    },
    'data-current': { setWhen: 'The item is the page of `pageIndex`.' },
  },
  roles: {
    root: null,
    pageSizeLabel: null,
    pageSize: null,
    rangeLabel: 'status',
    controls: 'navigation',
    first: 'button',
    previous: 'button',
    list: null,
    item: 'button',
    ellipsis: null,
    next: 'button',
    last: 'button',
  },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'anywhere',
      action: 'Native. Moves focus to the next or previous enabled control; a disabled control is skipped.',
    },
    { key: 'Enter, Space', context: 'first, previous, next, last, item', action: 'Native. Goes to that page.' },
    { key: 'The keys of the Select', context: 'page-size trigger', action: 'As the shipped Select.' },
  ],
  defaultElements: {
    root: 'div',
    pageSizeLabel: 'span',
    pageSize: 'div',
    rangeLabel: 'div',
    controls: 'nav',
    first: 'button',
    previous: 'button',
    list: 'div',
    item: 'button',
    ellipsis: 'span',
    next: 'button',
    last: 'button',
  },
  form: 'None: the Paginator is not a form control. It has no hidden input and no `name`.',
};
