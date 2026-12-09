import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/**
 * Autocomplete anatomy: a root that renders no element, a text input with a clear part, and a portaled list of
 * options, option groups and separators. The adapter decides who writes each part.
 */
export const autocompleteAnatomy: Anatomy<
  'autocomplete',
  {
    readonly root: AnatomyPart;
    readonly input: AnatomyPart;
    readonly clear: AnatomyPart;
    readonly content: AnatomyPart;
    readonly option: AnatomyPart;
    readonly optionContent: AnatomyPart;
    readonly optionIndicator: AnatomyPart;
    readonly optionLeading: AnatomyPart;
    readonly optionDescription: AnatomyPart;
    readonly optionGroup: AnatomyPart;
    readonly optionGroupLabel: AnatomyPart;
    readonly separator: AnatomyPart;
    readonly empty: AnatomyPart;
  }
> = defineAnatomy({
  block: 'autocomplete',
  parts: {
    root: { name: 'Root', description: 'Renders no element: it holds the state and provides it to the parts.' },
    input: {
      name: 'Input',
      description:
        'A native `input` with role `combobox`. DOM focus stays in it while the list is open; typing filters the options.',
    },
    clear: {
      name: 'Clear',
      description: 'A `button` that empties the value and the text. It is `hidden` while there is nothing to clear.',
    },
    content: {
      name: 'Content',
      description: 'The `listbox`, portaled and positioned under the input or the Form field box.',
    },
    option: { name: 'Option', description: 'An option of the list. Its content must not be interactive.' },
    optionContent: {
      name: 'Option content',
      description: 'The text of an option; it is also the text the filter reads.',
    },
    optionIndicator: {
      name: 'Option indicator',
      description: "Decorative: the selected mark; holds the theme's icon while its option is selected.",
    },
    optionLeading: {
      name: 'Option leading',
      description: 'Decorative: an icon or a picture before the text of an option; it holds the author content.',
    },
    optionDescription: {
      name: 'Option description',
      description: 'A smaller text under or beside the text of an option. It describes the option.',
    },
    optionGroup: { name: 'Option group', description: 'Groups options under a label; role `group`.' },
    optionGroupLabel: { name: 'Option group label', description: 'The label of an option group: text or markup.' },
    separator: {
      name: 'Separator',
      description: 'Empty, decorative: a line between options or groups. Keys never land on it.',
    },
    empty: {
      name: 'Empty',
      description: 'A polite status element; its text is shown while no option is visible.',
    },
  },
});
