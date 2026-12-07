import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/**
 * Time picker anatomy: a root that holds the segments of the time and a trigger, and a portaled list of times. The
 * segments are those of the Time field.
 */
export const timePickerAnatomy: Anatomy<
  'time-picker',
  {
    readonly root: AnatomyPart;
    readonly field: AnatomyPart;
    readonly segment: AnatomyPart;
    readonly trigger: AnatomyPart;
    readonly triggerIcon: AnatomyPart;
    readonly content: AnatomyPart;
    readonly option: AnatomyPart;
    readonly optionContent: AnatomyPart;
    readonly optionIndicator: AnatomyPart;
  }
> = defineAnatomy({
  block: 'time-picker',
  parts: {
    root: {
      name: 'Root',
      description:
        'The `group`. It holds the field, the trigger and the hidden form input, and renders the facts of the control as `data-*`. It is the box when the picker stands alone; inside a Form field the field wrapper is the box.',
    },
    field: {
      name: 'Field',
      description: 'Holds the segments of the time as its direct children. It has no role: the root is the group.',
    },
    segment: {
      name: 'Segment',
      description:
        'One unit of the time (hour, minute, second or day period) the user types into or steps with the arrow keys, or the fixed text between two units. An editable segment is a `spinbutton`; the order, the separators and the digits follow the locale.',
    },
    trigger: {
      name: 'Trigger',
      description:
        'A native `button` with role `combobox` at the end of the box. It opens the list. DOM focus stays on it while the list is open.',
    },
    triggerIcon: {
      name: 'Trigger icon',
      description: "Decorative: the trigger's icon. It shows its own content, else the theme's clock icon.",
    },
    content: {
      name: 'Content',
      description: 'The `listbox`, portaled and positioned under the picker or the Form field box.',
    },
    option: { name: 'Option', description: 'One time of the list.' },
    optionContent: { name: 'Option content', description: 'The text of an option.' },
    optionIndicator: {
      name: 'Option indicator',
      description: "Decorative: the selected mark; holds the theme's icon while its option is selected.",
    },
  },
});
