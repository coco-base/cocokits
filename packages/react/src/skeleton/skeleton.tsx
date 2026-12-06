'use client';

import type { ReactElement } from 'react';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { getSkeletonProps, skeletonAnatomy } from '@cocokits/machines/skeleton';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import type { SkeletonProps } from './skeleton.types';

function SkeletonImpl(props: SkeletonProps): ReactElement {
  const parts = getSkeletonProps();
  const themeAttrs = useThemeAttrs(skeletonAnatomy);
  // `aria-hidden` is the machine's: an author value is dropped. `ref` is one of the props and reaches the span.
  return (
    <span
      {...mergeProps({ ...themeAttrs.root, ...toReactProps(parts.root) }, withoutReserved(props, ['aria-hidden']))}
    />
  );
}

/** The {@link Skeleton} component and its `displayName`. */
interface SkeletonComponent {
  (props: SkeletonProps): ReactElement;
  displayName: string;
}

/**
 * A placeholder with the shape of content that is still loading: a line of text, a block or a circle. It renders an
 * empty `<span>` that is hidden from assistive technology (`aria-hidden="true"`, which an author value cannot change),
 * has no role and is not focusable. The element is fixed, so there is no `render`. Native `span` props pass through,
 * and `ref` reaches the element.
 *
 * Show Skeletons while the data loads and the real content after: the Skeleton has no state of its own. Set its size
 * with a class or `style`. To tell assistive technology that a region loads, put `aria-busy="true"` on the container
 * and add one `role="status"` text for the region, never one per Skeleton.
 *
 * @example
 * <section aria-busy={loading} aria-label="Order">
 *   {loading ? <Skeleton className="line" /> : <p>{order.title}</p>}
 * </section>
 * @cckPart root
 * @param props - The Skeleton props.
 * @returns The rendered span.
 */
export const Skeleton: SkeletonComponent = Object.assign(SkeletonImpl, { displayName: 'Skeleton' });
