import type { ComponentMeta } from '@cocokits/shared';

const STATE_ATTRS = ['data-indeterminate', 'data-complete'];

/** Progress meta: data for tests and docs, never read at runtime. */
export const progressMeta: ComponentMeta<'root' | 'track' | 'indicator' | 'label' | 'value'> = {
  dataAttrs: {
    root: STATE_ATTRS,
    track: STATE_ATTRS,
    indicator: STATE_ATTRS,
    label: STATE_ATTRS,
    value: STATE_ATTRS,
  },
  dataAttrDetails: {
    'data-indeterminate': { setWhen: 'There is no value: the task has started and its size is not known yet.' },
    'data-complete': { setWhen: 'The value has reached `max`.' },
  },
  roles: { root: 'progressbar', track: null, indicator: null, label: null, value: null },
  keyboard: [],
  defaultElements: { root: 'span', track: 'span', indicator: 'span', label: 'span', value: 'span' },
  form: 'None: a progress is read-only and takes no part in a form.',
};
