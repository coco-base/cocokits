import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** The part names of the Date picker and the Date range picker, in anatomy order. */
export type DatePickerPartName = 'root' | 'field' | 'segment' | 'separator' | 'trigger' | 'triggerIcon' | 'content';

/**
 * Date picker anatomy, the block of both roots: a root with one field (two in a range picker) of segments, a
 * trigger that opens the popup and the popup that holds the Calendar.
 */
export const datePickerAnatomy: Anatomy<
  'date-picker',
  Readonly<Record<DatePickerPartName, AnatomyPart>>
> = defineAnatomy({
  block: 'date-picker',
  parts: {
    root: {
      name: 'Root',
      description:
        'The `group`. It holds the fields, the separator, the trigger and the hidden form inputs, and renders the facts of the picker as `data-*`. It is the box when the picker stands alone; inside a form field the field wrapper is the box.',
    },
    field: {
      name: 'Field',
      description:
        'The group of segments of one date. A range picker has two, named by `data-position` (`start` and `end`) and by their own `group` role; a Date picker has one and the root is its group.',
    },
    segment: {
      name: 'Segment',
      description:
        'One unit of the date (year, month or day) the user types into or steps with the arrow keys, or the fixed text between two units. An editable segment is a `spinbutton`; the order, the separators and the digits follow the locale.',
    },
    separator: {
      name: 'Separator',
      description: 'The text between the two fields of a range picker. It is hidden from assistive technology.',
    },
    trigger: {
      name: 'Trigger',
      description:
        'A `button` that opens and closes the popup. It is also the trigger of the Popover, so it carries the Popover trigger class and its `aria-*` and `data-state`.',
    },
    triggerIcon: {
      name: 'Trigger icon',
      description: 'The icon inside the trigger, hidden from assistive technology.',
    },
    content: {
      name: 'Content',
      description:
        'The popup. It is also the content of the Popover, so it carries the Popover content class, `role="dialog"`, `aria-modal`, `data-state`, `data-side` and `data-align`. It holds the Calendar, then the content the author adds.',
    },
  },
});
