import type { ComponentPropsWithRef } from 'react';

/**
 * Props of the {@link Skeleton}. Native `span` props pass through, and `ref` reaches the element. The element is
 * always an empty `<span>` and always `aria-hidden="true"`, so there is no `render`, no `children` and no
 * `aria-hidden` prop. Set the size with a class or `style`.
 */
export type SkeletonProps = Omit<ComponentPropsWithRef<'span'>, 'color' | 'children' | 'aria-hidden'>;
