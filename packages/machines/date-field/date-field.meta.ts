import type { ComponentMeta } from '@cocokits/shared';
import {
  segmentedFieldAttrDetails,
  segmentedFieldForm,
  segmentedFieldKeyboard,
  segmentedFieldRootAttrs,
  segmentedFieldSegmentAttrs,
} from './segmented-field.meta';

/** Date field meta: data for tests and docs, never read at runtime. */
export const dateFieldMeta: ComponentMeta<'root' | 'segment'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/',
  dataAttrs: { root: segmentedFieldRootAttrs, segment: segmentedFieldSegmentAttrs },
  dataAttrDetails: segmentedFieldAttrDetails,
  roles: { root: 'group', segment: 'spinbutton' },
  keyboard: segmentedFieldKeyboard,
  defaultElements: { root: 'div', segment: 'span' },
  form: `${segmentedFieldForm} The value is \`YYYY-MM-DD\` (Gregorian, local), \`''\` for no value.`,
};
