'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { mergeProps, withoutReserved } from './merge-props';
import { useMergedRef } from './use-merged-ref';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/**
 * What {@link usePartProps} merges.
 *
 * @typeParam P - The render props of the component the part belongs to.
 */
export interface PartPropsInput<P extends object> {
  /** The part's own props: theme attributes, machine props. */
  readonly ours: Readonly<Record<string, unknown>>;
  /** The consumer's props, without `ref` and `render`. */
  readonly rest: Readonly<Record<string, unknown>>;
  /** The attributes the machine owns; a consumer value can never replace them. */
  readonly reserved: readonly string[];
  /** The consumer's `ref`. */
  readonly ref: Ref<HTMLElement> | undefined;
  /** The consumer's `render`. */
  readonly render: ReactElement | ((props: P) => ReactElement) | undefined;
  /** An internal ref to merge in, such as the Root's registration of the input. */
  readonly internalRef?: Ref<HTMLElement> | undefined;
}

/**
 * The props of a part: the part's own props under the consumer's, with the consumer's `ref`, the `ref` of an element
 * given through `render` and the internal one merged.
 *
 * @typeParam P - The render props of the component the part belongs to.
 * @param input - The part's props, the consumer's and the refs.
 * @returns The merged props, ready for the render helper.
 */
export function usePartProps<P extends object>(input: PartPropsInput<P>): P {
  const { ours, rest, reserved, ref, render, internalRef } = input;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, internalRef);
  return mergeProps({ ...ours, ref: mergedRef }, withoutReserved(rest, reserved)) as unknown as P;
}
