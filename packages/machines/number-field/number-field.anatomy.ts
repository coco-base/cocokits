import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Number field anatomy: a group that holds the text input and the optional increase and decrease buttons. */
export const numberFieldAnatomy: Anatomy<
  'number-field',
  {
    readonly root: AnatomyPart;
    readonly input: AnatomyPart;
    readonly increment: AnatomyPart;
    readonly decrement: AnatomyPart;
  }
> = defineAnatomy({
  block: 'number-field',
  parts: {
    root: {
      name: 'Root',
      description:
        'The group. It is the box when the field stands alone, holds the ten form facts as `data-*` and the hidden form input.',
    },
    input: {
      name: 'Input',
      description:
        'The text input that shows the number in the format of the locale. The control of a form field and the only tab stop. The element is always an `input`.',
    },
    increment: {
      name: 'Increment',
      description:
        'The optional button that adds a step. It is not in the tab order. The element is always a `button`.',
    },
    decrement: {
      name: 'Decrement',
      description:
        'The optional button that subtracts a step. It is not in the tab order. The element is always a `button`.',
    },
  },
});
