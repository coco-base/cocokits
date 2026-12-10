'use client';

import { isValidElement, useEffect, useId, useRef, type ReactElement, type Ref } from 'react';
import {
  PROGRESS_NAME_WARNING,
  getProgressProps,
  getProgressValueText,
  progressAnatomy,
} from '@cocokits/machines/progress';
import { toReactProps, useLocale, useThemeAttrs } from '@cocokits/react-core';
import { hasAccessibleName } from '@cocokits/utils';
import { isDevelopment } from '../internal/dev';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { ProgressContext } from './progress-context';
import { useProgressConfig } from './progress-config';
import type { ProgressPart, ProgressRenderProps, ProgressRootProps, ProgressState } from './progress.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes the machine owns: an author's value never replaces them. */
const RESERVED = ['role', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'];

function ProgressRootImpl({
  render,
  ref,
  children,
  value,
  min,
  max,
  format,
  locale,
  getValueLabel,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ...rest
}: ProgressRootProps): ReactElement {
  const themeAttrs = useThemeAttrs(progressAnatomy).root;
  const generatedId = useId();
  const rootId = id ?? generatedId;
  const config = useProgressConfig({ format });
  const resolvedLocale = useLocale(locale);

  const valueText = getProgressValueText({
    value,
    min,
    max,
    locale: resolvedLocale,
    format: config.format,
    getValueLabel,
  });
  const { root, warnings, ...parts } = getProgressProps({
    id: rootId,
    value,
    min,
    max,
    valueText,
    ariaLabel,
    ariaLabelledby,
  });

  const warning = warnings.join('\n');
  useEffect(() => {
    if (!isDevelopment()) return;
    for (const message of warning.split('\n')) if (message !== '') console.warn(message);
  }, [warning]);

  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const ownRef = useRef<HTMLElement | null>(null);
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, ownRef);

  const nameKey = `${ariaLabel ?? ''}|${ariaLabelledby ?? ''}`;
  useEffect(() => {
    if (!isDevelopment()) return undefined;
    const frame = requestAnimationFrame(() => {
      const element = ownRef.current;
      if (element && element.getAttribute('aria-hidden') !== 'true' && !hasAccessibleName(element)) {
        console.warn(PROGRESS_NAME_WARNING);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [nameKey]);

  const props = mergeProps(
    { ...themeAttrs, ...toReactProps(root), ref: mergedRef },
    { ...withoutReserved(rest, RESERVED), children },
  );
  return (
    <ProgressContext.Provider value={parts}>
      {renderElement<ProgressRenderProps, ProgressState>(render, 'span', props as unknown as ProgressRenderProps, {
        status: parts.status,
      })}
    </ProgressContext.Provider>
  );
}

/**
 * How far a task has come, as a bar or, in a theme, a ring. It renders a `<span role="progressbar">` and holds a
 * `Progress.Track` with a `Progress.Indicator`, and optionally a `Progress.Label` and a `Progress.Value`.
 *
 * A progress needs a name: put a `Progress.Label` in it, or give `aria-label` or `aria-labelledby`. Without a value
 * the progress is indeterminate (busy). It never changes its value; your code does.
 *
 * Native `span` props pass through, except the five attributes the progress owns, and `ref` reaches the element.
 *
 * @example
 * <Progress.Root value={40}>
 *   <Progress.Track><Progress.Indicator /></Progress.Track>
 *   <Progress.Label>Uploading</Progress.Label>
 *   <Progress.Value />
 * </Progress.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const ProgressRoot: ProgressPart<ProgressRootProps> = Object.assign(ProgressRootImpl, {
  displayName: 'Progress.Root',
});
