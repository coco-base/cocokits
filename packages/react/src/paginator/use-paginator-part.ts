'use client';

import { isValidElement, type Ref } from 'react';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import type { PaginatorRenderProps } from './paginator.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** What {@link usePaginatorPartProps} merges. */
export interface PaginatorPartPropsInput {
  /** The part's own props: theme attributes, machine props. */
  readonly ours: Readonly<Record<string, unknown>>;
  /** The consumer's props, without `ref` and `render`. */
  readonly rest: Readonly<Record<string, unknown>>;
  /** The attributes the machine owns; a consumer value can never replace them. */
  readonly reserved: readonly string[];
  /** The consumer's `ref`. */
  readonly ref: Ref<HTMLElement> | undefined;
  /** The consumer's `render`. */
  readonly render: unknown;
}

/**
 * The props of a Paginator part: the part's own props under the consumer's, with the consumer's `ref` and the `ref`
 * of an element given through `render` merged.
 *
 * @param input - The part's props, the consumer's and the refs.
 * @returns The merged props, ready for the render helper.
 */
export function usePaginatorPartProps(input: PaginatorPartPropsInput): PaginatorRenderProps {
  const { ours, rest, reserved, ref, render } = input;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  return mergeProps({ ...ours, ref: mergedRef }, withoutReserved(rest, reserved)) as unknown as PaginatorRenderProps;
}
