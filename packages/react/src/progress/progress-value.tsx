'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { progressAnatomy } from '@cocokits/machines/progress';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useProgressContext } from './progress-context';
import type { ProgressValueProps, ProgressPart, ProgressRenderProps, ProgressState } from './progress.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function ProgressValueImpl({ render, ref, children, ...rest }: ProgressValueProps): ReactElement {
  const { value: part, status } = useProgressContext('Progress.Value');
  const themeAttrs = useThemeAttrs(progressAnatomy).value;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const { text, ...state } = part;
  const content = hasContent(children) ? children : text;
  const props = mergeProps({ ...themeAttrs, ...toReactProps(state), ref: mergedRef }, { ...rest, children: content });
  return renderElement<ProgressRenderProps, ProgressState>(render, 'span', props as unknown as ProgressRenderProps, {
    status,
  });
}

/**
 * The value as text. It renders a `<span aria-hidden="true">` that shows the value text, such as `42%`, or your own
 * content.
 *
 * @remarks
 * Your content does not change `aria-valuetext`. The part is empty when there is no value.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Progress.Value />
 * @cckPart value
 * @param props - The Value props.
 * @returns The rendered element.
 */
export const ProgressValue: ProgressPart<ProgressValueProps> = Object.assign(ProgressValueImpl, {
  displayName: 'Progress.Value',
});
