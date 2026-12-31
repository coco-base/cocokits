import type { ComponentMeta } from '@cocokits/shared';

/** Tooltip meta: data for tests and docs, never read at runtime. */
export const tooltipMeta: ComponentMeta<'root' | 'trigger' | 'content' | 'title' | 'description' | 'arrow'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/',
  dataAttrs: {
    root: [],
    trigger: ['data-state'],
    content: ['data-state', 'data-side', 'data-align'],
    title: [],
    description: [],
    arrow: [],
  },
  dataAttrDetails: {
    'data-state': {
      values: ['open', 'closed'],
      setWhen:
        "Always set: `open` while the tooltip is shown, `closed` otherwise. Not written on an element that is also a Menu, sub-menu, Popover or Dialog trigger: there the overlay trigger's `data-state` stays.",
    },
    'data-side': {
      values: ['top', 'bottom', 'left', 'right'],
      default: 'top',
      setWhen:
        'Always set: the side of the trigger the content sits on, the `side` asked for until positioning flips the content to fit.',
    },
    'data-align': {
      values: ['start', 'center', 'end', 'stretch'],
      default: 'center',
      setWhen:
        'Always set: how the content lines up with the trigger, the `align` asked for until positioning shifts the content to fit.',
    },
  },
  roles: { root: null, trigger: null, content: 'tooltip', title: null, description: null, arrow: null },
  keyboard: [
    {
      key: 'Tab (focus arrives)',
      context: 'trigger',
      action: 'Shows the tooltip at once, when the focus is keyboard focus (focus-visible only).',
    },
    {
      key: 'Escape',
      context: 'trigger focused, tooltip shown',
      action: 'Hides the tooltip through the dismissal stack (cdk). Focus stays on the trigger.',
    },
    { key: 'Tab (focus leaves)', context: 'trigger', action: 'Hides the tooltip.' },
  ],
  defaultElements: { trigger: 'button', content: 'div', title: 'div', description: 'div', arrow: 'span' },
  form: 'None: Tooltip is not a form control.',
};
