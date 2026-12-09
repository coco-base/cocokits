import type { RootOption } from './option-types';

/** The outlines of the placeholder; no token collection holds them. */
const SKELETON_SHAPES = ['text', 'rectangle', 'circle'] as const;

/** The ways the placeholder moves; no token collection holds them. */
const SKELETON_ANIMATIONS = ['pulse', 'wave', 'none'] as const;

/** The options of the Skeleton. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type SkeletonOptions = Readonly<{
  shape: RootOption<typeof SKELETON_SHAPES>;
  animation: RootOption<typeof SKELETON_ANIMATIONS>;
}>;

/** The options of the Skeleton. */
export const skeletonOptions: SkeletonOptions = {
  shape: {
    attrName: 'shape',
    values: SKELETON_SHAPES,
    default: 'text',
    partNames: ['root'],
    description: 'The outline of the placeholder: a line of text, a block or a circle.',
  },
  animation: {
    attrName: 'animation',
    values: SKELETON_ANIMATIONS,
    default: 'pulse',
    partNames: ['root'],
    description: 'How the placeholder moves while it waits: it fades, a light band crosses it, or it stays still.',
  },
};
