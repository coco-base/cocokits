import type { ComponentMeta } from '@cocokits/shared';

/** Checkbox group meta: data for tests and docs, never read at runtime. */
export const checkboxGroupMeta: ComponentMeta<'root'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/',
  dataAttrs: {
    root: ['data-disabled', 'data-required', 'data-invalid', 'data-touched', 'data-submitted', 'data-orientation'],
  },
  dataAttrDetails: {
    'data-disabled': { setWhen: 'The group, or its form field, is disabled.' },
    'data-required': { setWhen: 'The group, or its form field, is required.' },
    'data-invalid': {
      setWhen:
        'The group is invalid (the `invalid` fact, or required with nothing checked), also before any error shows.',
    },
    'data-touched': { setWhen: 'The user has left the group.' },
    'data-submitted': { setWhen: 'A submit of the form that holds the group was attempted.' },
    'data-orientation': {
      values: ['vertical', 'horizontal'],
      default: 'vertical',
      setWhen: 'Always set: the orientation the theme lays the checkboxes out in.',
    },
  },
  roles: { root: 'group' },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'checkbox in the group',
      action: 'Native: each enabled checkbox is its own tab stop. The group adds no key.',
    },
    {
      key: 'Space',
      context: 'checkbox in the group',
      action: 'Native: toggles the checkbox and its value in the group.',
    },
  ],
  defaultElements: { root: 'div' },
  form:
    'Native: each checkbox is its own form control and shares the `name` of the group (`name=value` for each ' +
    'checked one). No hidden input. Inside a form field the group is the labeled element: the Label names it ' +
    'through `aria-labelledby`, and the hints and errors describe it.',
};
