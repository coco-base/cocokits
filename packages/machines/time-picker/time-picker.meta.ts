import type { ComponentMeta } from '@cocokits/shared';
import {
  segmentedFieldAttrDetails,
  segmentedFieldForm,
  segmentedFieldKeyboard,
  segmentedFieldRootAttrs,
  segmentedFieldSegmentAttrs,
} from '../date-field';

type Part =
  'root' | 'field' | 'segment' | 'trigger' | 'triggerIcon' | 'content' | 'option' | 'optionContent' | 'optionIndicator';

/** Time picker meta: data for tests and docs, never read at runtime. */
export const timePickerMeta: ComponentMeta<Part> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/',
  dataAttrs: {
    root: [...segmentedFieldRootAttrs, 'data-state'],
    field: [],
    segment: segmentedFieldSegmentAttrs,
    trigger: ['data-state'],
    triggerIcon: [],
    content: ['data-state', 'data-side', 'data-align'],
    option: ['data-selected', 'data-highlighted', 'data-disabled'],
    optionContent: [],
    optionIndicator: [],
  },
  dataAttrDetails: {
    ...segmentedFieldAttrDetails,
    'data-focused': { setWhen: 'Focus is inside the picker: on a segment or on the trigger.' },
    'data-state': {
      values: ['open', 'closed'],
      default: 'closed',
      setWhen: 'Always set: `open` while the list is open, `closed` otherwise.',
    },
    'data-side': {
      values: ['top', 'bottom', 'left', 'right'],
      default: 'bottom',
      setWhen: 'Always set once the list is positioned: the side of the picker the list sits on.',
    },
    'data-align': {
      values: ['start', 'center', 'end', 'stretch'],
      default: 'start',
      setWhen: 'Always set once the list is positioned: how the list lines up with the picker.',
    },
    'data-selected': { setWhen: 'The option is the one the value stands on, in the units the granularity shows.' },
    'data-highlighted': { setWhen: 'The option is the active one, by keyboard or pointer.' },
    'data-disabled': {
      setWhen: 'On the root, the picker is disabled; on an option, `optionConfig` disables it.',
    },
  },
  roles: {
    root: 'group',
    field: null,
    segment: 'spinbutton',
    trigger: 'combobox',
    triggerIcon: null,
    content: 'listbox',
    option: 'option',
    optionContent: null,
    optionIndicator: null,
  },
  keyboard: [
    ...segmentedFieldKeyboard,
    {
      key: 'Alt+ArrowDown',
      context: 'segment',
      action: 'Opens the list (if closed) and moves focus to the trigger; the unit does not change.',
    },
    {
      key: 'Escape',
      context: 'segment, list open',
      action: 'Closes the list; focus stays on the segment.',
    },
    {
      key: 'ArrowDown, Alt+ArrowDown, Enter, Space',
      context: 'trigger, closed',
      action: 'Opens the list and highlights the selected option, else the first enabled one.',
    },
    {
      key: 'ArrowUp, Home',
      context: 'trigger, closed',
      action: 'Opens the list and highlights the first enabled option.',
    },
    { key: 'End', context: 'trigger, closed', action: 'Opens the list and highlights the last enabled option.' },
    {
      key: 'ArrowDown / ArrowUp',
      context: 'trigger, open',
      action: 'Highlights the next or previous enabled option. Stops at the ends.',
    },
    { key: 'Home / End', context: 'trigger, open', action: 'Highlights the first or the last enabled option.' },
    { key: 'PageDown / PageUp', context: 'trigger, open', action: 'Moves the highlight 10 options down or up.' },
    {
      key: 'Enter, Space, Alt+ArrowUp',
      context: 'trigger, open',
      action: 'Chooses the highlighted option and closes the list; with no highlight it only closes.',
    },
    { key: 'Escape', context: 'trigger, open', action: 'Closes the list without a choice and stops the event.' },
    {
      key: 'Tab, Shift+Tab',
      context: 'trigger, open',
      action: 'Closes the list without choosing; focus moves on.',
    },
  ],
  defaultElements: {
    root: 'div',
    field: 'span',
    segment: 'span',
    trigger: 'button',
    triggerIcon: 'span',
    content: 'div',
    option: 'div',
    optionContent: 'span',
    optionIndicator: 'span',
  },
  form: `${segmentedFieldForm} The value is \`HH:mm\` or \`HH:mm:ss\` with seconds (24-hour, local), \`''\` for no value. A choice from the list sets the time and keeps the day.`,
};
