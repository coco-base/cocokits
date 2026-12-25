'use client';

import { isValidElement, useRef, type MouseEvent, type ReactElement, type Ref } from 'react';
import { collapsibleAnatomy, getCollapsibleProps } from '@cocokits/machines/collapsible';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { nonNativeButtonProps, useElementKind } from '../internal/button-kind';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useCollapsibleContext } from './collapsible-context';
import type {
  CollapsiblePart,
  CollapsibleRenderProps,
  CollapsibleState,
  CollapsibleTriggerProps,
} from './collapsible.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the collapsible; a consumer value can never replace them. */
const RESERVED = ['aria-expanded', 'aria-controls', 'aria-disabled', 'data-state', 'data-disabled'];

function CollapsibleTriggerImpl({ nativeButton = true, render, ref, ...rest }: CollapsibleTriggerProps): ReactElement {
  const context = useCollapsibleContext('Collapsible.Trigger');
  const themeAttrs = useThemeAttrs(collapsibleAnatomy).trigger;
  const triggerRef = useRef<HTMLElement | null>(null);
  const { registerTrigger } = context;
  useIsomorphicLayoutEffect(() => registerTrigger(() => triggerRef.current), [registerTrigger]);

  // The machine props of a native or non-native trigger; the handlers are wired below.
  const { trigger } = getCollapsibleProps({ ...context.state, nativeButton }, context.dispatch);
  // The machine gives a tab stop only to a trigger it takes out of the tab order.
  const { tabIndex: machineTabIndex, ...machineProps } = withoutReserved(
    toReactProps(trigger),
    nativeButton ? ['onClick'] : ['onClick', 'type', 'disabled'],
  );
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useElementKind(
    'Collapsible.Trigger',
    nativeButton,
    useMergedRef<HTMLElement>(ref, elementRef, triggerRef),
  );
  const nonNative = nativeButton ? {} : nonNativeButtonProps();
  // A disabled non-native trigger has no `disabled` attribute: the machine's `aria-disabled` and the transition stop it.
  const outOfTabOrder = machineTabIndex !== undefined;
  const ours = {
    ...themeAttrs,
    ...machineProps,
    ...nonNative,
    ...(outOfTabOrder ? { tabIndex: machineTabIndex } : {}),
    onClick: (event: MouseEvent<HTMLElement>) => {
      trigger.onClick(event.nativeEvent);
    },
    ref: mergedRef,
  };
  const reserved = outOfTabOrder ? [...RESERVED, 'tabIndex'] : RESERVED;
  const props = mergeProps(ours, withoutReserved(rest, reserved)) as unknown as CollapsibleRenderProps;
  return renderElement<CollapsibleRenderProps, CollapsibleState>(render, 'button', props, {
    open: context.open,
    disabled: context.disabled,
  });
}

/**
 * The button that opens and closes the content. It renders a `<button type="button">` with `aria-expanded` and
 * `aria-controls`.
 *
 * @remarks
 * Native button props pass through, and `ref` reaches the element. A root may hold several triggers. It has native
 * `disabled` when the collapsible is disabled. Its name is its text; an icon-only trigger needs an `aria-label`.
 *
 * To render another element or component, use `render`. An element that is not a `<button>` also needs
 * `nativeButton={false}`.
 *
 * @example
 * <Collapsible.Trigger>Details</Collapsible.Trigger>
 * @cckPart trigger
 * @param props - The Trigger props.
 * @returns The rendered element.
 */
export const CollapsibleTrigger: CollapsiblePart<CollapsibleTriggerProps> = Object.assign(CollapsibleTriggerImpl, {
  displayName: 'Collapsible.Trigger',
});
