import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Time field anatomy: one root that holds the segments of the time. */
export const timeFieldAnatomy: Anatomy<'time-field', { readonly root: AnatomyPart; readonly segment: AnatomyPart }> =
  defineAnatomy({
    block: 'time-field',
    parts: {
      root: {
        name: 'Root',
        description:
          'The `group`. It holds the segments and the hidden form input, and renders the facts of the field as `data-*`. It is the box when the field stands alone; inside a form field the field wrapper is the box.',
      },
      segment: {
        name: 'Segment',
        description:
          'One unit of the time (hour, minute, second or day period) the user types into or steps with the arrow keys, or the fixed text between two units. An editable segment is a `spinbutton`; the order, the separators and the digits follow the locale.',
      },
    },
  });
