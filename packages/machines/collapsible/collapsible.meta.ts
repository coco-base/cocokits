import type { ComponentMeta } from '@cocokits/shared';

/** Collapsible meta: data for tests and docs, never read at runtime. */
export const collapsibleMeta: ComponentMeta<'root' | 'trigger' | 'indicator' | 'content'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
  dataAttrs: {
    root: ['data-state', 'data-disabled'],
    trigger: ['data-state', 'data-disabled'],
    indicator: ['data-state'],
    content: ['data-state', 'data-disabled'],
  },
  dataAttrDetails: {
    'data-state': {
      values: ['open', 'closed'],
      default: 'closed',
      setWhen: 'Always set: `open` while the content is shown, `closed` while it is hidden.',
    },
    'data-disabled': { setWhen: 'The collapsible is disabled.' },
  },
  roles: { root: null, trigger: 'button', indicator: null, content: null },
  keyboard: [
    {
      key: 'Enter / Space',
      context: 'trigger',
      action:
        'Toggles the content. Native on a `button`; a key handler on a trigger that is not a native button. It does nothing while disabled.',
    },
    {
      key: 'Tab / Shift+Tab',
      context: 'page',
      action:
        'Native. The trigger is a stop; the focusable children of open content follow, closed content is skipped.',
    },
  ],
  defaultElements: { root: 'div', trigger: 'button', indicator: 'span', content: 'div' },
  form: 'None: Collapsible is not a form control. Controls in closed content are in a native form only with `forceMount`.',
};
