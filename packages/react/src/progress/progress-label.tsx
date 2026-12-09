'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { progressAnatomy } from '@cocokits/machines/progress';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useProgressContext } from './progress-context';
import type { ProgressLabelProps, ProgressPart, ProgressRenderProps, ProgressState } from './progress.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function ProgressLabelImpl({ render, ref, children, ...rest }: ProgressLabelProps): ReactElement {
  const { label: part, status } = useProgressContext('Progress.Label');
  const themeAttrs = useThemeAttrs(progressAnatomy).label;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps({ ...themeAttrs, ...toReactProps(part), ref: mergedRef }, { ...rest, children });
  return renderElement<ProgressRenderProps, ProgressState>(render, 'span', props as unknown as ProgressRenderProps, {
    status,
  });
}

/**
 * The text that names the progress. It renders a `<span>` whose `id` is `<root id>-label`, and the Root points at it
 * with `aria-labelledby`, also in the server HTML.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Progress.Label>Uploading photos</Progress.Label>
 * @cckPart label
 * @param props - The Label props.
 * @returns The rendered element.
 */
export const ProgressLabel: ProgressPart<ProgressLabelProps> = Object.assign(ProgressLabelImpl, {
  displayName: 'Progress.Label',
});
