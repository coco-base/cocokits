import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Skeleton anatomy: one empty root part, the placeholder shape of content that is loading. */
export const skeletonAnatomy: Anatomy<'skeleton', { readonly root: AnatomyPart }> = defineAnatomy({
  block: 'skeleton',
  parts: {
    root: {
      name: 'Root',
      description:
        'The placeholder shape of content that is still loading. It is empty and hidden from assistive technology.',
    },
  },
});
