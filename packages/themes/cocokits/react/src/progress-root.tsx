'use client';

import type { ReactElement } from 'react';
import { Progress as BaseProgress, type ProgressRootProps as BaseProgressRootProps } from '@cocokits/react/progress';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ProgressOptions = CocokitsThemeConfig['components']['progress'];

/** The `shape` values of the cocokits theme. */
export type ProgressShape = ProgressOptions['shape']['values'][number];
/** The `size` values of the cocokits theme. */
export type ProgressSize = ProgressOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type ProgressColor = ProgressOptions['color']['values'][number];
/** The `animation` values of the cocokits theme. */
export type ProgressAnimation = ProgressOptions['animation']['values'][number];
/** The `speed` values of the cocokits theme. */
export type ProgressSpeed = ProgressOptions['speed']['values'][number];

/** Props of the themed {@link Progress.Root}: the base props plus the five cocokits options. */
export interface ProgressRootProps extends BaseProgressRootProps {
  /**
   * Draws the progress as a bar or as a ring; a ring without a value is a spinner.
   */
  readonly shape?: ProgressShape | null | undefined;
  /**
   * Thickness of the bar, or diameter and thickness of the ring.
   */
  readonly size?: ProgressSize | null | undefined;
  /**
   * Color family of the done part, rendered as `data-cck-color`.
   */
  readonly color?: ProgressColor | null | undefined;
  /**
   * How a progress without a value moves: at one pace, stretching while it moves, or fading in place.
   */
  readonly animation?: ProgressAnimation | null | undefined;
  /**
   * Pace of the movement of a progress without a value.
   */
  readonly speed?: ProgressSpeed | null | undefined;
}

function ThemedProgressRoot({ shape, size, color, animation, speed, ...props }: ProgressRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="progress" options={{ shape, size, color, animation, speed }}>
      <BaseProgress.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Progress.Root} component and its `displayName`. */
export interface ProgressRootComponent {
  (props: ProgressRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Progress root. It renders the base Progress root and supplies `shape`, `size`, `color`, `animation` and
 * `speed` to it, which renders the `data-*` attributes on the parts. Each option resolves in order: the prop, then the
 * `ThemeProvider` override, then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Progress.Root value={40} shape="circle" size="lg" color="success">
 *   <Progress.Track><Progress.Indicator /></Progress.Track>
 *   <Progress.Label>Upload</Progress.Label>
 *   <Progress.Value />
 * </Progress.Root>
 * @cckPart root
 */
export const ProgressRoot: ProgressRootComponent = Object.assign(ThemedProgressRoot, { displayName: 'Progress.Root' });
