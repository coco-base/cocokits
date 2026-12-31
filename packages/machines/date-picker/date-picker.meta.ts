import type { ComponentMeta, DataAttrDetail, MetaKeyboardRow } from '@cocokits/shared';
import {
  segmentedFieldAttrDetails,
  segmentedFieldForm,
  segmentedFieldKeyboard,
  segmentedFieldRootAttrs,
  segmentedFieldSegmentAttrs,
} from '../date-field';
import type { DatePickerPartName } from './date-picker.anatomy';

const attrDetails: Readonly<Record<string, DataAttrDetail>> = {
  ...segmentedFieldAttrDetails,
  'data-state': {
    values: ['open', 'closed'],
    default: 'closed',
    setWhen:
      'Always set, on the root, the trigger and the content: `open` while the popup is open, `closed` otherwise.',
  },
  'data-position': {
    values: ['start', 'end'],
    setWhen: 'A range picker only: which date the field holds.',
  },
  'data-side': {
    values: ['top', 'bottom', 'left', 'right'],
    default: 'bottom',
    setWhen:
      'Always set on the content: the side of the trigger the popup sits on, the `side` asked for until positioning flips it to fit.',
  },
  'data-align': {
    values: ['start', 'center', 'end', 'stretch'],
    default: 'start',
    setWhen:
      'Always set on the content: how the popup lines up with the picker, the `align` asked for until positioning shifts it to fit.',
  },
};

const keyboard: readonly MetaKeyboardRow[] = [
  ...segmentedFieldKeyboard,
  { key: 'Alt+Down Arrow', context: 'segment, popup closed', action: 'Opens the popup.' },
  { key: 'Enter / Space', context: 'trigger', action: 'Native. Opens or closes the popup.' },
  {
    key: 'Escape',
    context: 'popup',
    action: 'Closes the popup, after dropping the first day of a range that waits for its second.',
  },
  {
    key: 'Tab / Shift+Tab',
    context: 'popup',
    action: 'Moves to the next or previous element of the popup, wrapping at the ends. The page outside is inert.',
  },
  { key: 'Enter / Space', context: 'day', action: 'Selects the day; closes the popup when `closeOnSelect` is on.' },
  {
    key: 'Right Arrow / Left Arrow',
    context: 'last start segment / first end segment (range)',
    action: 'Moves focus to the other field.',
  },
  {
    key: 'Backspace',
    context: 'empty first end segment (range)',
    action: 'Moves focus to the last start segment.',
  },
];

/** Date picker meta, the same for both roots: data for tests and docs, never read at runtime. */
export const datePickerMeta: ComponentMeta<DatePickerPartName> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/',
  dataAttrs: {
    root: [...segmentedFieldRootAttrs, 'data-state'],
    field: ['data-position'],
    segment: segmentedFieldSegmentAttrs,
    separator: [],
    trigger: ['data-state'],
    triggerIcon: [],
    content: ['data-state', 'data-side', 'data-align'],
  },
  dataAttrDetails: attrDetails,
  roles: {
    root: 'group',
    field: null,
    segment: 'spinbutton',
    separator: null,
    trigger: null,
    triggerIcon: null,
    content: 'dialog',
  },
  keyboard,
  defaultElements: {
    root: 'div',
    field: 'span',
    segment: 'span',
    separator: 'span',
    trigger: 'button',
    triggerIcon: 'span',
    content: 'div',
  },
  form: `${segmentedFieldForm} The Date picker submits one input (\`name\`), the range picker two (\`startName\`, \`endName\`), each \`YYYY-MM-DD\` (Gregorian, local), \`''\` for no value.`,
};
