import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Toggle anatomy: one root, the button that stays pressed. */
export const toggleAnatomy: Anatomy<'toggle', { readonly root: AnatomyPart }> = defineAnatomy({
  block: 'toggle',
  parts: {
    root: {
      name: 'Root',
      description:
        'The button that stays pressed. It reports the pressed state as `aria-pressed` and `data-pressed` (`aria-checked` inside a single Toggle group).',
    },
  },
});
