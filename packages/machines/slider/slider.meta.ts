import type { ComponentMeta } from '@cocokits/shared';
import { formFieldStateAttrs } from '../form-field';

const rootFacts: readonly string[] = formFieldStateAttrs.filter((attr) => attr !== 'data-filled');

/** The handled rows of the keyboard table. The keymap has the same rows; a test holds the two together. */
const keyRows = [
  { row: 'Right Arrow, Up Arrow', action: 'Raises the value by `step`.' },
  { row: 'Left Arrow, Down Arrow', action: 'Lowers the value by `step`.' },
  { row: 'Page Up / Page Down', action: 'Raises or lowers the value by `largeStep`.' },
  { row: 'Shift + an arrow key', action: 'As the arrow key, by `largeStep`.' },
  {
    row: 'Home / End',
    action: 'Moves to the lowest or highest value the thumb may take (its neighbour limits it in a range).',
  },
] as const;

/** Slider meta: data for tests and docs, never read at runtime. */
export const sliderMeta: ComponentMeta<'root' | 'track' | 'range' | 'marks' | 'mark' | 'thumb' | 'input' | 'value'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/',
  dataAttrs: {
    root: [...rootFacts, 'data-orientation', 'data-dragging'],
    track: ['data-orientation', 'data-disabled'],
    range: ['data-orientation', 'data-disabled'],
    marks: ['data-orientation', 'data-disabled'],
    mark: ['data-orientation', 'data-disabled', 'data-in-range'],
    thumb: ['data-orientation', 'data-disabled', 'data-dragging', 'data-thumb'],
    input: [],
    value: ['data-orientation', 'data-disabled'],
  },
  dataAttrDetails: {
    'data-orientation': {
      values: ['horizontal', 'vertical'],
      default: 'horizontal',
      setWhen:
        'Always set: the direction of the track, `horizontal` unless the orientation prop says otherwise. `vertical` puts the lowest value at the bottom.',
    },
    'data-dragging': { setWhen: 'A pointer drags: on the root, and on the thumb that is dragged.' },
    'data-thumb': {
      values: ['start', 'end'],
      setWhen: 'The Slider is a range: `start` on the first thumb, `end` on the second.',
    },
    'data-in-range': {
      setWhen: 'The value of the mark lies in the filled range (from the start, or between the thumbs).',
    },
    'data-disabled': { setWhen: 'The slider is disabled.' },
    'data-readonly': { setWhen: 'The slider is read-only.' },
    'data-required': { setWhen: 'The slider is required. It only marks the field: a range input always has a value.' },
    'data-invalid': { setWhen: 'The slider is invalid, also before any error shows.' },
    'data-pending': { setWhen: 'A validator is still running on the slider.' },
    'data-touched': { setWhen: 'The user has left the slider (focus left both thumbs).' },
    'data-dirty': { setWhen: 'The user has edited the slider.' },
    'data-submitted': { setWhen: 'A submit of the form that holds the slider was attempted.' },
    'data-focused': { setWhen: 'A thumb input of the slider has focus.' },
  },
  roles: { root: null, track: null, range: null, marks: null, mark: null, thumb: null, input: 'slider', value: null },
  keyboard: [
    {
      key: 'Tab / Shift+Tab',
      context: 'thumb',
      action:
        'Moves focus to the next or previous tab stop: every thumb input is one, start before end. A disabled slider is skipped; a read-only one stays focusable (native).',
    },
    ...keyRows.map(({ row, action }) => ({ key: row, context: 'thumb', action })),
  ],
  defaultElements: {
    root: 'div',
    track: 'span',
    range: 'span',
    marks: 'span',
    mark: 'span',
    thumb: 'span',
    input: 'input',
    value: 'output',
  },
  form:
    'Native: each thumb is an `input type="range"` and the form control, so FormData (the root `name` on both inputs ' +
    'of a range), reset, the `form` attribute and fieldsets work as plain HTML. No hidden input.',
};
