import type { ComponentMeta } from '@cocokits/shared';

/** Toggle meta: data for tests and docs, never read at runtime. */
export const toggleMeta: ComponentMeta<'root'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/',
  dataAttrs: { root: ['data-pressed', 'data-disabled'] },
  dataAttrDetails: {
    'data-pressed': { setWhen: 'The Toggle is pressed (its own state alone, the group value inside a group).' },
    'data-disabled': {
      setWhen:
        'The Toggle, its Toggle group, the group Form field or a disabling `fieldset` disables it: a native button gets disabled too, any other element gets aria-disabled.',
    },
  },
  roles: { root: null },
  keyboard: [
    {
      key: 'Enter',
      context: 'focused Toggle',
      action:
        'Native: presses or releases it. Inside a group a press on the pressed Toggle releases it, unless `disallowEmpty` keeps the last pressed Toggle pressed.',
    },
    {
      key: 'Space',
      context: 'focused Toggle',
      action:
        'Native: presses or releases it. Inside a group a press on the pressed Toggle releases it, unless `disallowEmpty` keeps the last pressed Toggle pressed.',
    },
    {
      key: 'Tab / Shift+Tab',
      context: 'Toggle alone',
      action: 'Moves focus in and out. A disabled Toggle is skipped.',
    },
  ],
  defaultElements: { root: 'button' },
  form: 'None: a pressed button is not a form value. Use a Switch or a Checkbox, or a Toggle group (which submits its value).',
};
