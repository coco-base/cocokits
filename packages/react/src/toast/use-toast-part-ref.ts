'use client';

import { isValidElement, type ReactNode, type Ref, type RefCallback } from 'react';
import { useMergedRef } from '../internal/use-merged-ref';

/**
 * The one ref of a Toast part: the `ref` of the part, the `ref` of the element given through `render`, and a ref of
 * the part's own.
 *
 * @param ref - The `ref` prop of the part.
 * @param render - The `render` prop of the part.
 * @param own - The ref the part needs itself.
 * @returns One callback ref.
 */
export function useToastPartRef<T extends HTMLElement>(
  ref: Ref<T> | undefined,
  render: ReactNode | ((...args: never[]) => unknown),
  own?: Ref<HTMLElement>,
): RefCallback<HTMLElement> {
  const element = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  return useMergedRef<HTMLElement>(ref, element, own);
}
