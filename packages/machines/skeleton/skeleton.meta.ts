import type { ComponentMeta } from '@cocokits/shared';

/** Skeleton meta: data for tests and docs, never read at runtime. */
export const skeletonMeta: ComponentMeta<'root'> = {
  dataAttrs: { root: [] },
  roles: { root: null },
  keyboard: [],
  defaultElements: { root: 'span' },
  form: 'None: a skeleton is a placeholder and takes no part in a form.',
};
