'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { progressAnatomy } from '@cocokits/machines/progress';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useProgressContext } from './progress-context';
import type { ProgressTrackProps, ProgressPart, ProgressRenderProps, ProgressState } from './progress.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function ProgressTrackImpl({ render, ref, children, ...rest }: ProgressTrackProps): ReactElement {
  const { track: part, status } = useProgressContext('Progress.Track');
  const themeAttrs = useThemeAttrs(progressAnatomy).track;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps({ ...themeAttrs, ...toReactProps(part), ref: mergedRef }, { ...rest, children });
  return renderElement<ProgressRenderProps, ProgressState>(render, 'span', props as unknown as ProgressRenderProps, {
    status,
  });
}

/**
 * The full length of the task: it holds the `Progress.Indicator`. It renders a `<span>`.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Progress.Track><Progress.Indicator /></Progress.Track>
 * @cckPart track
 * @param props - The Track props.
 * @returns The rendered element.
 */
export const ProgressTrack: ProgressPart<ProgressTrackProps> = Object.assign(ProgressTrackImpl, {
  displayName: 'Progress.Track',
});
