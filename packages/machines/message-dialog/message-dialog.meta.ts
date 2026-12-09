import type { ComponentMeta } from '@cocokits/shared';

/** Message dialog meta: data for tests and docs, never read at runtime. */
export const messageDialogMeta: ComponentMeta<'root' | 'icon' | 'field' | 'cancel' | 'confirm'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/',
  dataAttrs: {
    root: ['data-type'],
    icon: [],
    field: [],
    cancel: [],
    confirm: ['data-pending'],
  },
  dataAttrDetails: {
    'data-type': {
      values: ['alert', 'confirm', 'prompt'],
      default: 'alert',
      setWhen: 'Always set: which of the three dialogs it is.',
    },
    'data-pending': {
      setWhen:
        'A `validate` Promise of the Prompt is running; the confirm button also has `aria-busy` and `aria-disabled`.',
    },
  },
  roles: {
    root: null,
    icon: null,
    field: null,
    cancel: null,
    confirm: null,
  },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'inside the dialog',
      action: 'Native (modal dialog). Moves to the next or previous focusable element.',
    },
    {
      key: 'Escape',
      context: 'the dialog is the topmost layer',
      action: 'Answers as Cancel (the Alert closes). With a Select or Autocomplete list open it closes only the list.',
    },
    { key: 'Enter / Space', context: 'cancel, confirm, close', action: 'Native button press.' },
    {
      key: 'Enter',
      context: 'a one-line field (`input`, `autocomplete` with its list closed)',
      action: 'The confirm press.',
    },
    { key: 'Enter', context: 'textarea', action: 'A new line.' },
    { key: 'any other', context: 'the field control', action: "The control's own keys." },
  ],
  defaultElements: {
    root: 'div',
    icon: 'span',
    field: 'form',
    cancel: 'button',
    confirm: 'button',
  },
  form: 'Not a form control: the dialog answers through its result, and the `field` form is never submitted to a server.',
};
