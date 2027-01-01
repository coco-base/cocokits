import type { ComponentMeta } from '@cocokits/shared';
import { formFieldMeta } from '../form-field';

/** File upload meta: data for tests and docs, never read at runtime. */
export const fileUploadMeta: ComponentMeta<'root' | 'input' | 'trigger' | 'dropzone'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/',
  dataAttrs: {
    root: formFieldMeta.dataAttrs.root,
    input: [],
    trigger: ['data-disabled', 'data-readonly'],
    dropzone: ['data-dragging', 'data-drag-reject', 'data-disabled', 'data-readonly'],
  },
  dataAttrDetails: {
    'data-disabled': {
      setWhen: 'The root, or its form field, is disabled. The trigger and the dropzone follow the root.',
    },
    'data-readonly': {
      setWhen: 'The root, or its form field, is read-only. The trigger and the dropzone follow the root.',
    },
    'data-required': { setWhen: 'The root, or its form field, is required.' },
    'data-invalid': {
      setWhen:
        'The root is invalid (the `invalid` fact, or required with an empty value), also before any error shows.',
    },
    'data-pending': { setWhen: 'A validator is still running on the root or its field.' },
    'data-touched': { setWhen: 'The focus has left the root.' },
    'data-dirty': { setWhen: 'A pick or a drop has changed the value.' },
    'data-submitted': { setWhen: 'A submit of the form that holds the root was attempted.' },
    'data-focused': { setWhen: 'The focus is inside the root.' },
    'data-filled': { setWhen: 'The value holds a file.' },
    'data-dragging': {
      setWhen: 'A drag that carries files is over the dropzone. Never set while the root is disabled or read-only.',
    },
    'data-drag-reject': {
      setWhen:
        'During that drag, it is certain that no dragged file fits `accept`: every token is a MIME type, every dragged file has a type and none matches. An unknown type never sets it; the drop is checked again anyway.',
    },
  },
  roles: { root: 'group', input: null, trigger: null, dropzone: null },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'trigger',
      action:
        'Native: moves focus in and out. The input and the dropzone are no tab stops; a disabled trigger is skipped.',
    },
    {
      key: 'Enter, Space',
      context: 'trigger',
      action: 'Native button activation: opens the file dialog. A read-only root opens nothing.',
    },
  ],
  defaultElements: { root: 'div', input: 'input', trigger: 'button', dropzone: 'div' },
  form:
    'Native: the hidden `input type="file"` is the control. `name`, `form`, `required`, `disabled`, `multiple` and ' +
    '`accept` are its attributes, and it takes part in FormData, constraint validation, a disabled fieldset and ' +
    'reset as plain HTML. A reset empties the value. Inside a form field the root is the labeled element: the ' +
    'Label names it through `aria-labelledby`, and the hints and errors describe it.',
};
