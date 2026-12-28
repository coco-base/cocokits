import type { DataAttrDetail, MetaKeyboardRow } from '@cocokits/shared';
import { formFieldMeta } from '../form-field';

/** The data attributes of the root of a segmented field: the ten facts of a form control. */
export const segmentedFieldRootAttrs: readonly string[] = formFieldMeta.dataAttrs.root;

/** The data attributes of a segment. */
export const segmentedFieldSegmentAttrs: readonly string[] = ['data-type', 'data-placeholder'];

/** The details of every `data-*` of a segmented field: the facts of the field, then the two of a segment. */
export const segmentedFieldAttrDetails: Readonly<Record<string, DataAttrDetail>> = {
  ...formFieldMeta.dataAttrDetails,
  'data-invalid': {
    setWhen:
      'The field is invalid (the `invalid` fact, or a complete value outside `min` or `max`) and the user left it or tried to submit.',
  },
  'data-focused': { setWhen: 'Focus is in one of the segments.' },
  'data-filled': { setWhen: 'The value is not `null`.' },
  'data-type': {
    values: ['year', 'month', 'day', 'hour', 'minute', 'second', 'dayPeriod', 'literal'],
    setWhen:
      'Always set: the unit the segment edits, or `literal` for the fixed text between two units (a `/`, a `:`, a space).',
  },
  'data-placeholder': { setWhen: 'An editable segment has no value and shows its placeholder text.' },
};

/**
 * The keys of a segmented field, the same rows for the Date field and the Time field. The Right and Left Arrow
 * rows are the physical directions; there is no right-to-left mirroring in this version.
 */
export const segmentedFieldKeyboard: readonly MetaKeyboardRow[] = [
  {
    key: 'Tab / Shift+Tab',
    context: 'segment',
    action: 'Native: next / previous editable segment, then out of the field.',
  },
  { key: 'Right Arrow', context: 'segment', action: 'Focuses the next editable segment; stays on the last one.' },
  { key: 'Left Arrow', context: 'segment', action: 'Focuses the previous editable segment; stays on the first one.' },
  {
    key: 'Up Arrow / Down Arrow',
    context: 'editable segment',
    action:
      'Adds or subtracts one, wrapping inside the unit; on an empty unit it seeds today (date units) or zero (time units); on the day period it toggles AM and PM.',
  },
  {
    key: 'Page Up / Page Down',
    context: 'editable segment',
    action: 'A larger step: year 5, month 2, day 7, hour 2, minute 15, second 15.',
  },
  { key: 'Home / End', context: 'editable segment', action: 'Sets the lowest / highest number of the unit.' },
  {
    key: 'Digit',
    context: 'number segment',
    action:
      'Types into the unit; focus moves on when no further digit can fit. Digits of the locale are accepted. A leading zero stays until the next digit.',
  },
  {
    key: 'First letter of the AM or PM text',
    context: 'day period',
    action:
      'Sets AM or PM. Where both texts start with the same letters, the first letter that differs between them sets it.',
  },
  {
    key: 'Backspace, Delete',
    context: 'editable segment',
    action: 'Removes the last digit; the last digit removed empties the segment. The day period is emptied at once.',
  },
  { key: 'Backspace', context: 'empty segment', action: 'Focuses the previous editable segment.' },
  {
    key: 'Enter',
    context: 'segment',
    action: 'Nothing: the default is prevented, so no line break is typed and no implicit submit starts.',
  },
];

/** The form contract of a segmented field, in one sentence; each block adds its text format. */
export const segmentedFieldForm: string =
  'A hidden text input carries the value, so the field takes part in FormData, constraint validation, the `form` ' +
  'attribute, reset and a disabled `fieldset` as plain HTML.';
