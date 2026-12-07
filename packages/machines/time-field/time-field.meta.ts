import type { ComponentMeta } from '@cocokits/shared';
import {
  segmentedFieldAttrDetails,
  segmentedFieldForm,
  segmentedFieldKeyboard,
  segmentedFieldRootAttrs,
  segmentedFieldSegmentAttrs,
} from '../date-field';

/** Time field meta: data for tests and docs, never read at runtime. */
export const timeFieldMeta: ComponentMeta<'root' | 'segment'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/',
  dataAttrs: { root: segmentedFieldRootAttrs, segment: segmentedFieldSegmentAttrs },
  dataAttrDetails: segmentedFieldAttrDetails,
  roles: { root: 'group', segment: 'spinbutton' },
  keyboard: segmentedFieldKeyboard,
  defaultElements: { root: 'div', segment: 'span' },
  form: `${segmentedFieldForm} The value is \`HH:mm\` or \`HH:mm:ss\` with seconds (24-hour, local), \`''\` for no value.`,
};
