import type { ComponentMeta } from '@cocokits/shared';

/** Alert meta: data for tests and docs, never read at runtime. */
export const alertMeta: ComponentMeta<'root' | 'icon' | 'content' | 'title' | 'description' | 'actions'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/alert/',
  dataAttrs: { root: [], icon: [], content: [], title: [], description: [], actions: [] },
  roles: { root: 'alert', icon: null, content: null, title: null, description: null, actions: null },
  keyboard: [],
  defaultElements: {
    root: 'div',
    icon: 'span',
    content: 'div',
    title: 'div',
    description: 'div',
    actions: 'div',
  },
  form: 'None: an alert is static text and takes no part in a form.',
};
