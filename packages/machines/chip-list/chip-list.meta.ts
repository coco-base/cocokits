import type { ComponentMeta } from '@cocokits/shared';
import { formFieldMeta } from '../form-field';

/** Chip list meta: data for tests and docs, never read at runtime. */
export const chipListMeta: ComponentMeta<'root' | 'input'> = {
  dataAttrs: { root: formFieldMeta.dataAttrs.root, input: [] },
  ...(formFieldMeta.dataAttrDetails ? { dataAttrDetails: formFieldMeta.dataAttrDetails } : {}),
  roles: { root: null, input: null },
  keyboard: [
    {
      key: 'Enter',
      context: 'text box with text',
      action:
        'Adds the text, trimmed, as a chip unless it is already there, clears the text box and keeps the form from submitting. The chip that fills the list takes the text box away, and the focus moves to the list itself. Ignored while an IME composition runs or a modifier is held.',
    },
    {
      key: 'Enter',
      context: 'text box without text',
      action: 'Nothing is added; the implicit submission of the owner form goes on (native).',
    },
    {
      key: 'Enter, Space',
      context: 'remove button',
      action: 'Removes the chip (native button activation) and moves focus to the text box, else to the list itself.',
    },
    {
      key: 'Enter, Space',
      context: 'selectable chip',
      action: 'Toggles `selected` of the item (native button activation) and reports the change.',
    },
    {
      key: 'Backspace',
      context: 'empty text box',
      action:
        'Focuses the last chip, as rendered, that holds a focus stop. With text in the box, or during an IME composition, it deletes a character as usual.',
    },
    {
      key: 'Backspace',
      context: 'full list that has the focus itself',
      action: 'Focuses the last chip, as rendered, that holds a focus stop.',
    },
    {
      key: 'Backspace, Delete',
      context: 'focused chip',
      action:
        'Removes the chip only when it shows its remove button, as rendered, unless the entry is not removable or is disabled. Focus goes to the previous chip with a focus stop (Delete: the next one), else to the text box, else to the list itself.',
    },
    {
      key: 'Tab, Shift+Tab',
      context: 'chip list',
      action: 'Native order: each enabled remove button, then the text box. A full list has no text box.',
    },
    {
      key: 'The delimiter',
      context: 'text box, list not full',
      action: 'Adds the text before it, trimmed, unless it is empty or already a value.',
    },
    {
      key: 'Paste',
      context: 'text box with `addOnPaste`, list not full',
      action: 'Splits the pasted text by the delimiter and adds each piece.',
    },
    {
      key: 'ArrowDown, ArrowUp',
      context: 'text box with suggestions',
      action: 'Opens the suggestions and moves the highlight; the Autocomplete rules apply.',
    },
    {
      key: 'Enter',
      context: 'text box with suggestions',
      action:
        'Chooses the highlighted option (adds it, or removes it when it is a chip already) and keeps the suggestions open; with no highlighted option it adds the typed text, as without suggestions.',
    },
    {
      key: 'Escape',
      context: 'text box with suggestions',
      action: 'Closes the suggestions and keeps the typed text.',
    },
  ],
  defaultElements: { root: 'div', input: 'input' },
  form:
    'Native through hidden inputs, as the multiple Select: `name` and `form` go to one hidden input per value, ' +
    'and to one empty input while required and empty, so FormData, constraint validation and the `form` attribute ' +
    'work as plain HTML. The text box has no `name`. It carries the `form` attribute, so a list outside its form ' +
    "follows that form's reset and submit. A list with `max` entries has no text box: its root is then a group with the name, and it still follows the form. A reset restores the default value.",
};
