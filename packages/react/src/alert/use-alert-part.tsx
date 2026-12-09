'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { getAlertProps, alertAnatomy, type AlertRole } from '@cocokits/machines/alert';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement, type RenderProp } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { AlertRenderProps, AlertState } from './alert.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The props every part passes to the hook. */
export interface PartInput {
  readonly render?: RenderProp<AlertRenderProps, AlertState> | undefined;
  readonly ref?: Ref<HTMLElement> | undefined;
  readonly children?: AlertRenderProps['children'];
}

/**
 * The shared hook of the six Alert parts: the class of the part, the role of the root, `aria-hidden` of the icon
 * and the theme attributes. Internal.
 *
 * @param part - Which part this is.
 * @param defaultTag - The element to render without `render`.
 * @param props - The part props, `role` already taken out.
 * @param role - The role of the root.
 * @returns The rendered element.
 */
export function useAlertPart(
  part: keyof ReturnType<typeof getAlertProps>,
  defaultTag: string,
  props: PartInput,
  role?: AlertRole,
): ReactElement {
  const { render, ref, ...rest } = props;
  const themeAttrs = useThemeAttrs(alertAnatomy)[part];
  const machineProps = getAlertProps(role === undefined ? undefined : { role })[part];
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const merged = mergeProps(
    { ...themeAttrs, ...toReactProps(machineProps), ref: mergedRef },
    rest,
  ) as unknown as AlertRenderProps;
  return renderElement<AlertRenderProps, AlertState>(render, defaultTag, merged, {});
}
