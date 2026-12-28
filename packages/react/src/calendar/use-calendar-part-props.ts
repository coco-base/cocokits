'use client';

import { isValidElement, type Ref } from 'react';
import { mergeProps, withoutEmptyName, withoutReserved } from '../internal/merge-props';
import type { RenderProp } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { CalendarRenderProps } from './calendar.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** What {@link useCalendarPartProps} merges. */
export interface CalendarPartPropsOptions {
  /** The props of the part: theme attributes, machine props and handlers. */
  readonly ours: Readonly<Record<string, unknown>>;
  /** The props of the author, which win over `ours` except the reserved ones. */
  readonly rest: Readonly<Record<string, unknown>>;
  /** The attributes that state a fact; an author value never replaces them. */
  readonly reserved?: readonly string[] | undefined;
  /** The `ref` prop of the part. */
  readonly ref: Ref<HTMLElement> | undefined;
  /** The `render` prop of the part, for the ref of its element. */
  readonly render?: RenderProp<never, never> | undefined;
}

/**
 * The merged props of a Calendar part: the part's own props, then the author's, with the refs of the part and of
 * the element given through `render` merged into one.
 *
 * @param options - The part's props, the author's props and the refs.
 * @returns The props to render the element with.
 */
export function useCalendarPartProps({
  ours,
  rest,
  reserved = [],
  ref,
  render,
}: CalendarPartPropsOptions): CalendarRenderProps {
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  return mergeProps(
    { ...ours, ref: mergedRef },
    withoutEmptyName(withoutReserved(rest, reserved)),
  ) as unknown as CalendarRenderProps;
}
