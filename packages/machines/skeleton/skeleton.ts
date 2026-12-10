import { skeletonAnatomy } from './skeleton.anatomy';
import type { SkeletonParts } from './skeleton.types';

/**
 * Computes the root props of a Skeleton. Pure.
 *
 * @returns The root props: the class and `aria-hidden="true"`.
 */
export function getSkeletonProps(): SkeletonParts {
  return { root: { class: skeletonAnatomy.classes.root, 'aria-hidden': 'true' } };
}
