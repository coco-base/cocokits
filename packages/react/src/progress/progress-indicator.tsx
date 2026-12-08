'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { progressAnatomy } from '@cocokits/machines/progress';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useProgressContext } from './progress-context';
import type { ProgressIndicatorProps, ProgressPart, ProgressRenderProps, ProgressState } from './progress.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function ProgressIndicatorImpl({ render, ref, children, ...rest }: ProgressIndicatorProps): ReactElement {
  const { indicator: part, status } = useProgressContext('Progress.Indicator');
  const themeAttrs = useThemeAttrs(progressAnatomy).indicator;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps({ ...themeAttrs, ...toReactProps(part), ref: mergedRef }, { ...rest, children });
  return renderElement<ProgressRenderProps, ProgressState>(render, 'span', props as unknown as ProgressRenderProps, {
    status,
  });
}

/**
 * The part of the task that is done. Its length follows `--progress-percent`, which the Root writes. It renders a `<span>`.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Progress.Indicator />
 * @cckPart indicator
 * @param props - The Indicator props.
 * @returns The rendered element.
 */
export const ProgressIndicator: ProgressPart<ProgressIndicatorProps> = Object.assign(ProgressIndicatorImpl, {
  displayName: 'Progress.Indicator',
});
