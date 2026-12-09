'use client';

import { isValidElement, type ReactElement, type ReactNode, type Ref } from 'react';
import { breadcrumbAnatomy, type BreadcrumbParts } from '@cocokits/machines/breadcrumb';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement, type RenderProp } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { BreadcrumbRenderProps, BreadcrumbState } from './breadcrumb.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** What a part hands over: its own props apart from the machine's, so the helper can merge them. */
interface BreadcrumbPartInput {
  readonly render: RenderProp<BreadcrumbRenderProps, BreadcrumbState> | undefined;
  readonly ref: Ref<HTMLElement> | undefined;
  readonly children: ReactNode;
  readonly rest: Readonly<Record<string, unknown>>;
  /** The attributes the part states itself; an author value never replaces them. */
  readonly reserved?: readonly string[];
}

/**
 * Renders one Breadcrumb part: the machine props of the part, the theme attributes, the author's props and the
 * merged ref, on the part's element or on the one `render` gives.
 *
 * @param part - The anatomy part.
 * @param tag - The element the part renders by default.
 * @param machine - The machine props of the part.
 * @param input - The author's props.
 * @returns The rendered element.
 */
export function useBreadcrumbPart(
  part: keyof BreadcrumbParts,
  tag: string,
  machine: BreadcrumbParts[keyof BreadcrumbParts],
  { render, ref, children, rest, reserved = [] }: BreadcrumbPartInput,
): ReactElement {
  const themeAttrs = useThemeAttrs(breadcrumbAnatomy)[part];
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const props = mergeProps(
    { ...themeAttrs, ...toReactProps(machine), ref: mergedRef },
    { ...withoutReserved(rest, reserved), children },
  ) as unknown as BreadcrumbRenderProps;
  return renderElement<BreadcrumbRenderProps, BreadcrumbState>(render, tag, props, {});
}
