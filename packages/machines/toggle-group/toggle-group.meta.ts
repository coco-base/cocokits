import type { ComponentMeta } from '@cocokits/shared';

/** Toggle group meta: data for tests and docs, never read at runtime. */
export const toggleGroupMeta: ComponentMeta<'root'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/radio/',
  dataAttrs: {
    root: ['data-orientation', 'data-multiple', 'data-disabled', 'data-required', 'data-invalid'],
  },
  dataAttrDetails: {
    'data-orientation': {
      values: ['horizontal', 'vertical'],
      setWhen: 'Always set. It is the axis of the arrow keys; `aria-orientation` follows it on a `radiogroup` only.',
    },
    'data-multiple': { setWhen: 'The `multiple` prop is on: several Toggles can be pressed and the role is `group`.' },
    'data-disabled': { setWhen: 'The group, or its form field, is disabled.' },
    'data-required': { setWhen: 'A press in the group, or in its form field, is required.' },
    'data-invalid': {
      setWhen:
        'The group is invalid (the `invalid` fact, or required with nothing pressed) and the user left it (`touched`) or tried to submit (`submitted`); `aria-invalid="true"` is set at the same time on a `radiogroup`.',
    },
  },
  roles: { root: 'radiogroup' },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'entering the group',
      action: 'Focuses the first pressed enabled Toggle, else the first enabled Toggle. One tab stop.',
    },
    { key: 'Tab / Shift+Tab', context: 'inside the group', action: 'Leaves the group.' },
    {
      key: 'Space / Enter',
      context: 'focused Toggle',
      action:
        'Native: presses or releases the focused Toggle. In the group a press on the pressed Toggle releases it, unless `disallowEmpty` keeps the last pressed Toggle pressed. Arrow keys never press.',
    },
    {
      key: 'ArrowRight / ArrowLeft',
      context: 'focused Toggle, horizontal group',
      action: 'Moves focus to the next / previous enabled Toggle; wraps with `loop`. The value does not change.',
    },
    {
      key: 'ArrowDown / ArrowUp',
      context: 'focused Toggle, vertical group',
      action: 'The same on the vertical axis.',
    },
    {
      key: 'Arrow of the other axis',
      context: 'focused Toggle',
      action: 'Nothing; the page may scroll.',
    },
    {
      key: 'Home / End',
      context: 'focused Toggle',
      action: 'Moves focus to the first / last enabled Toggle. The value does not change.',
    },
  ],
  defaultElements: { root: 'div' },
  form:
    'Hidden native inputs under `name`: one per pressed value, none when nothing is pressed, and one empty required ' +
    'input while `required` and empty, so the browser blocks the submit. The Toggles are buttons and carry no form ' +
    'value. After a reset of the owner form the group restores the value it had at mount. Inside a form field the ' +
    'group is the labeled element: the Label names it through `aria-labelledby`, and the hints and errors describe it. ' +
    'The `role` is `radiogroup` while single and `group` while `multiple`.',
};
