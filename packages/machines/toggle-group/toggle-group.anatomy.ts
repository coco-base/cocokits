import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Toggle group anatomy: one root around the Toggles. The items are `Toggle` components with their own anatomy. */
export const toggleGroupAnatomy: Anatomy<
  'toggle-group',
  {
    readonly root: AnatomyPart;
  }
> = defineAnatomy({
  block: 'toggle-group',
  parts: {
    root: {
      name: 'Root',
      description:
        'The `radiogroup` (a `group` while `multiple`). It holds the Toggles and the hidden form inputs, renders the group state as `data-*` and ARIA, and handles the arrow keys.',
    },
  },
});
