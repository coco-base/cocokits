import type { ComponentMeta } from '@cocokits/shared';
import { formFieldMeta } from '../form-field';

/** Number field meta: data for tests and docs, never read at runtime. */
export const numberFieldMeta: ComponentMeta<'root' | 'input' | 'increment' | 'decrement'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/',
  dataAttrs: {
    root: formFieldMeta.dataAttrs.root,
    input: [],
    increment: ['data-disabled'],
    decrement: ['data-disabled'],
  },
  dataAttrDetails: {
    ...formFieldMeta.dataAttrDetails,
    'data-disabled': {
      setWhen:
        'On the root: the field or its control is disabled. On a stepper: it cannot step, because the field is disabled or read-only, the value is at its limit, or the stepper is disabled.',
    },
    'data-invalid': {
      setWhen:
        'The field or its control is invalid, or the value is outside `min` and `max`; also before any error shows.',
    },
    'data-filled': { setWhen: 'The value is not `null`.' },
    'data-focused': { setWhen: 'The input has focus.' },
  },
  roles: { root: 'group', input: 'spinbutton', increment: null, decrement: null },
  keyboard: [
    {
      key: 'Up Arrow / Down Arrow',
      context: 'input',
      action: 'Commits the pending text, then adds or subtracts `step`.',
    },
    {
      key: 'Shift + Up / Down Arrow, Page Up / Page Down',
      context: 'input',
      action: 'Commits the pending text, then adds or subtracts `largeStep`.',
    },
    {
      key: 'Home / End',
      context: 'input, limit set',
      action: 'Commits the pending text, then sets `min` or `max` as given.',
    },
    {
      key: 'Home / End',
      context: 'input, limit not set',
      action: 'Native caret move to the start or end of the text.',
    },
    {
      key: 'Enter',
      context: 'input',
      action: 'Commits the pending text. A surrounding form with a submit button submits: the key is not prevented.',
    },
    { key: 'Text editing keys, paste', context: 'input', action: 'Native, through the typing filter.' },
    {
      key: 'Tab / Shift+Tab',
      context: 'input',
      action: 'Native. Leaving the input commits the text. The steppers are skipped.',
    },
  ],
  defaultElements: { root: 'div', input: 'input', increment: 'button', decrement: 'button' },
  form:
    'Native through one hidden text input that holds `String(value)`, or an empty text for no value, with the `name`, `form`, ' +
    '`required` and `disabled` of the field. The visible input has no `name` but the `form` attribute, so a ' +
    'reset, a submit attempt and a disabled fieldset reach it. A reset restores the value at mount.',
};
