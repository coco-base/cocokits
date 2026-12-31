import type { ComponentMeta } from '@cocokits/shared';

/** Autocomplete meta: data for tests and docs, never read at runtime. */
export const autocompleteMeta: ComponentMeta<
  | 'root'
  | 'input'
  | 'clear'
  | 'content'
  | 'option'
  | 'optionContent'
  | 'optionIndicator'
  | 'optionLeading'
  | 'optionDescription'
  | 'optionGroup'
  | 'optionGroupLabel'
  | 'separator'
  | 'empty'
> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/',
  dataAttrs: {
    root: [],
    input: ['data-state', 'data-multiple', 'data-disabled', 'data-readonly', 'data-required', 'data-invalid'],
    clear: ['data-disabled'],
    content: ['data-state', 'data-multiple', 'data-empty', 'data-side', 'data-align'],
    option: ['data-selected', 'data-highlighted', 'data-disabled'],
    optionContent: [],
    optionIndicator: [],
    optionLeading: [],
    optionDescription: [],
    optionGroup: ['data-disabled'],
    optionGroupLabel: [],
    separator: [],
    empty: [],
  },
  dataAttrDetails: {
    'data-state': {
      values: ['open', 'closed'],
      setWhen: 'Always set: `open` while the list is open, `closed` otherwise.',
    },
    'data-multiple': { setWhen: 'The Autocomplete takes several values.' },
    'data-disabled': {
      setWhen:
        'On the input and the clear part, the input is disabled or read-only; on an option, the option or its group is disabled; on a group, the group is disabled.',
    },
    'data-readonly': { setWhen: 'The input is read-only.' },
    'data-required': { setWhen: 'The input is required.' },
    'data-invalid': { setWhen: 'The input is invalid, also before any error shows.' },
    'data-side': {
      values: ['top', 'bottom', 'left', 'right'],
      default: 'bottom',
      setWhen:
        'Always set: the side of the input the content sits on, the `side` asked for until positioning flips the content to fit.',
    },
    'data-align': {
      values: ['start', 'center', 'end', 'stretch'],
      default: 'start',
      setWhen:
        'Always set: how the content lines up with the input, the `align` asked for until positioning shifts the content to fit.',
    },
    'data-empty': { setWhen: 'No option is visible: the filter hides them all or there are none.' },
    'data-selected': { setWhen: 'The option is selected.' },
    'data-highlighted': { setWhen: 'The option is the active one, by keyboard or pointer.' },
  },
  roles: {
    root: null,
    input: 'combobox',
    clear: null,
    content: 'listbox',
    option: 'option',
    optionContent: null,
    optionIndicator: null,
    optionLeading: null,
    optionDescription: null,
    optionGroup: 'group',
    optionGroupLabel: null,
    separator: 'none',
    empty: 'status',
  },
  keyboard: [
    {
      key: 'ArrowDown',
      context: 'closed',
      action: 'Opens the list and highlights the selected option, else the first enabled one.',
    },
    {
      key: 'ArrowUp',
      context: 'closed',
      action: 'Opens the list and highlights the selected option, else the last enabled one.',
    },
    { key: 'Alt+ArrowDown', context: 'closed', action: 'Opens the list without a highlight.' },
    {
      key: 'ArrowDown / ArrowUp',
      context: 'open',
      action:
        'Highlights the next or previous enabled visible option; with no highlight, the first or the last. Stops at the ends. Not flipped in rtl.',
    },
    {
      key: 'Enter',
      context: 'open, an option highlighted',
      action:
        'Chooses the highlighted option and prevents the default action. A single value closes the list; `multiple` toggles it and stays open.',
    },
    {
      key: 'Enter',
      context: 'open, no option highlighted',
      action:
        'Closes the list and takes the typed text over, as Tab does. The form then submits, except when `multiple` adds the text to the list.',
    },
    {
      key: 'Escape',
      context: 'open',
      action:
        'Closes the list without a choice and stops the event. The text stays, or is emptied with `multiple`. With `requireSelection` a single value becomes `null` when the typed text is not its text.',
    },
    { key: 'Alt+ArrowUp', context: 'open', action: 'Closes the list, as Escape does.' },
    {
      key: 'Tab, Shift+Tab',
      context: 'open',
      action:
        'Closes the list and takes the typed text over: the option with that text, without regard to case, else the text itself. With `requireSelection` a text without an option stays, and a single value becomes `null`. Focus moves on.',
    },
  ],
  defaultElements: {
    input: 'input',
    clear: 'button',
    content: 'div',
    option: 'div',
    optionContent: 'span',
    optionIndicator: 'span',
    optionLeading: 'span',
    optionDescription: 'span',
    optionGroup: 'div',
    optionGroupLabel: 'div',
    separator: 'div',
    empty: 'div',
  },
  form:
    'The visible input has no `name`. The value goes in hidden native inputs (`itemToStringValue(value)`, default ' +
    '`String(value)`; `multiple`: one input per value; a typed text is sent as it is) with `name`, `form`, `required` and `disabled`, so FormData, ' +
    'constraint validation, reset and fieldsets work. An invalid submit marks the input invalid and adds the ' +
    "browser's message to its description until the value changes or the form is reset. A reset restores the default " +
    'value and its text.',
};
