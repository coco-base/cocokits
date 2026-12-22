'use client';

import { Fragment, isValidElement, type Context, type ReactElement, type Ref } from 'react';
import { useThemeAttrs } from '@cocokits/react-core';
import type { Anatomy, AnatomyPart } from '@cocokits/shared';
import { mergeProps, withoutReserved } from './merge-props';
import { renderContainerRoot } from './render-container-root';
import {
  SEGMENTED_FIELD_RESERVED,
  useSegmentedField,
  type SegmentedFieldArgs,
  type SegmentedFieldHandle,
} from './segmented-field';
import type { FieldSegment, SegmentedFieldBaseProps, SegmentedFieldRenderProps } from './segmented-field.types';
import { useMergedRef } from './use-merged-ref';

/** The root props of a block, without the ones the block resolves itself: the locale and its own options. */
export type SegmentedFieldRootProps = Omit<SegmentedFieldBaseProps, 'locale'> & {
  readonly min?: Date | string | undefined;
  readonly max?: Date | string | undefined;
};

/** What differs between the blocks: the anatomy, the units, the resolved locale, the labels, the context, the part. */
export interface SegmentedFieldRootSpec extends Pick<
  SegmentedFieldArgs,
  'componentName' | 'anatomy' | 'units' | 'locale' | 'labels' | 'hourCycle'
> {
  /** The anatomy of the block: a root and a segment. */
  readonly anatomy: Anatomy<string, { readonly root: AnatomyPart; readonly segment: AnatomyPart }>;
  /** The context that gives the handle to the segments of the block. */
  readonly context: Context<SegmentedFieldHandle | null>;
  /** The segment part of the block, rendered for each segment when `children` is not set. */
  readonly Segment: (props: { readonly segment: FieldSegment }) => ReactElement;
}

/**
 * The body that the Root of every segmented block shares: the field engine, the merged ref, the root props, the
 * segments and the hidden input. Internal: a block root calls it after it resolves what is its own.
 *
 * @param props - The root props of the block, without `locale` and the options of the block.
 * @param spec - What differs between the blocks.
 * @returns The rendered field.
 */
export function useSegmentedFieldRoot(
  {
    children,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    name,
    form,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    disabled,
    readOnly,
    required,
    invalid,
    pending,
    touched,
    dirty,
    submitted,
    hidden,
    onFocus,
    onBlur,
    render,
    ref,
    ...rest
  }: SegmentedFieldRootProps,
  { context: FieldContext, Segment, ...spec }: SegmentedFieldRootSpec,
): ReactElement {
  const themeAttrs = useThemeAttrs(spec.anatomy);
  const handle = useSegmentedField({
    ...spec,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    name,
    form,
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    disabled,
    readOnly,
    required,
    invalid,
    pending,
    touched,
    dirty,
    submitted,
    hidden,
    onFocus,
    onBlur,
  });
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, handle.attachRoot);

  const root = mergeProps(
    {
      ...themeAttrs.root,
      ...handle.rootProps,
      ref: mergedRef,
      children: (
        <FieldContext value={handle}>
          {handle.segments.map((segment) => (
            <Fragment key={segment.id}>{children ? children(segment) : <Segment segment={segment} />}</Fragment>
          ))}
          {handle.hiddenInput}
        </FieldContext>
      ),
    },
    withoutReserved(rest, SEGMENTED_FIELD_RESERVED),
  ) as unknown as SegmentedFieldRenderProps;
  return renderContainerRoot<SegmentedFieldRenderProps, undefined>(render, root, undefined);
}
