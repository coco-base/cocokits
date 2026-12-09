'use client';

import type { ReactElement } from 'react';
import { Skeleton as BaseSkeleton, type SkeletonProps as BaseSkeletonProps } from '@cocokits/react/skeleton';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SkeletonOptions = CocokitsThemeConfig['components']['skeleton'];

/** The `shape` values of the cocokits theme. */
export type SkeletonShape = SkeletonOptions['shape']['values'][number];
/** The `animation` values of the cocokits theme. */
export type SkeletonAnimation = SkeletonOptions['animation']['values'][number];

/** Props of the themed {@link Skeleton}: the base props plus the two cocokits options. */
export type SkeletonProps = BaseSkeletonProps & {
  /**
   * The outline of the placeholder: a line of text, a block or a circle.
   */
  readonly shape?: SkeletonShape | null | undefined;
  /**
   * How the placeholder moves while it waits: it fades, a light band crosses it, or it stays still.
   */
  readonly animation?: SkeletonAnimation | null | undefined;
};

function ThemedSkeleton({ shape, animation, ...props }: SkeletonProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="skeleton" options={{ shape, animation }}>
      <BaseSkeleton {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Skeleton} component and its `displayName`. */
interface SkeletonComponent {
  (props: SkeletonProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Skeleton. It renders a fixed `<span>` and supplies `shape` and `animation` to the base Skeleton,
 * which renders the `data-*` attributes. Each option resolves in order: the prop, then the `ThemeProvider`
 * override, then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * The size is yours: give it a `className` with a width and a height. It is always `aria-hidden`, so mark the
 * loading region with `aria-busy` on your own container.
 *
 * @example
 * <Skeleton shape="circle" className="avatar-size" />
 * @cckPart root
 */
export const Skeleton: SkeletonComponent = Object.assign(ThemedSkeleton, { displayName: 'Skeleton' });
