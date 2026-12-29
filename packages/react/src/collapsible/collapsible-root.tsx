'use client';

import { isValidElement, useCallback, useId, useMemo, useRef, useState, type ReactElement, type Ref } from 'react';
import { writeContentSize } from '@cocokits/cdk/content-size';
import { focusedElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { createPresence, type Presence } from '@cocokits/cdk/presence';
import {
  collapsibleAnatomy,
  collapsibleContentSizeVariables,
  getCollapsibleProps,
  transitionCollapsible,
  type CollapsibleEvent,
  type CollapsibleState as MachineState,
} from '@cocokits/machines/collapsible';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { containsDeep, sortByDomOrder } from '@cocokits/utils';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useControllableState } from '../internal/use-controllable-state';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { CollapsibleContext, type CollapsibleContextValue } from './collapsible-context';
import type {
  CollapsibleChangeDetails,
  CollapsiblePart,
  CollapsibleRenderProps,
  CollapsibleRootProps,
  CollapsibleState,
} from './collapsible.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the collapsible; a consumer value can never replace them. */
const RESERVED = ['data-state', 'data-disabled'];

/** The root has no handler, so its props need no sender. */
const noop = (): void => undefined;

const isEnabled = (element: HTMLElement): boolean =>
  !element.hasAttribute('disabled') && element.getAttribute('aria-disabled') !== 'true';

function CollapsibleRootImpl({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  render,
  ref,
  children,
  ...rest
}: CollapsibleRootProps): ReactElement {
  const id = useId();
  const themeAttrs = useThemeAttrs(collapsibleAnatomy).root;
  const [open, setOpen] = useControllableState<boolean, CollapsibleChangeDetails>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    name: '<Collapsible.Root open>',
  });
  const contentRef = useRef<HTMLElement | null>(null);
  const triggers = useRef(new Set<() => HTMLElement | null>());
  // The content shows its children after it closes until its exit animation has finished.
  const [exited, setExited] = useState(!open);
  const present = open || !exited;

  const machineState = useMemo<MachineState>(
    () => ({ id, open, disabled, contentPresent: present }),
    [id, open, disabled, present],
  );

  // Read by `dispatch`, which the handlers of the parts call.
  const latest = useRef({ machineState, setOpen });
  useIsomorphicLayoutEffect(() => {
    latest.current = { machineState, setOpen };
  });

  const dispatch = useCallback((event: CollapsibleEvent): void => {
    const current = latest.current;
    const result = transitionCollapsible(current.machineState, event);
    if (result.effects.includes('notify') && event.type === 'TRIGGER.CLICK') {
      current.setOpen(result.open, { reason: 'trigger', event: event.event });
    }
  }, []);

  const rootProps = getCollapsibleProps(machineState, noop).root;

  // The size is written when the open state changes after mount, never on the first render, so content that is open
  // at first render shows at full height with no animation.
  const previousOpen = useRef(open);
  useIsomorphicLayoutEffect(() => {
    if (previousOpen.current === open) return;
    previousOpen.current = open;
    if (contentRef.current) writeContentSize(contentRef.current, collapsibleContentSizeVariables);
  }, [open]);

  const presence = useRef<Presence | null>(null);
  useIsomorphicLayoutEffect(() => {
    const created = createPresence({
      getElement: () => contentRef.current,
      onStateChange: (next) => {
        setExited(next === 'unmounted');
      },
    });
    presence.current = created;
    return () => {
      created.destroy();
      presence.current = null;
    };
  }, []);
  // After the changed state is rendered, so the exit animation already exists when it is read.
  useIsomorphicLayoutEffect(() => {
    presence.current?.setOpen(open);
  }, [open]);

  // When the content closes, by any cause (a click or the parent writing `open`), and focus is inside it, the machine
  // asks for the first enabled trigger outside the content. This runs after the commit that renders the closed state
  // and before the content is hidden, which waits for the presence.
  const previousFocusOpen = useRef(open);
  useIsomorphicLayoutEffect(() => {
    const before = previousFocusOpen.current;
    previousFocusOpen.current = open;
    if (!before || open) return;
    const content = contentRef.current;
    const active = focusedElement(document, [content]);
    const focusInContent = content !== null && active !== null && containsDeep(content, active);
    const found = sortByDomOrder(
      [...triggers.current].flatMap((read) => read() ?? []).filter((element) => !content?.contains(element)),
    ).find(isEnabled);
    const result = transitionCollapsible(
      { ...machineState, open: true, focusInContent, enabledTriggerOutside: found !== undefined && !disabled },
      { type: 'OPEN.SET', open: false },
    );
    if (result.effects.includes('focusTrigger')) moveFocusInFrame(found);
  }, [open]);

  const registerTrigger = useCallback((read: () => HTMLElement | null): (() => void) => {
    triggers.current.add(read);
    return () => {
      triggers.current.delete(read);
    };
  }, []);

  const context: CollapsibleContextValue = {
    state: machineState,
    dispatch,
    open,
    disabled,
    present,
    contentRef,
    registerTrigger,
  };

  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = { ...themeAttrs, ...toReactProps(rootProps), ref: mergedRef };
  const props = mergeProps(ours, { ...withoutReserved(rest, RESERVED), children }) as unknown as CollapsibleRenderProps;
  return (
    <CollapsibleContext.Provider value={context}>
      {renderElement<CollapsibleRenderProps, CollapsibleState>(render, 'div', props, { open, disabled })}
    </CollapsibleContext.Provider>
  );
}

/**
 * One block of content that a button shows and hides. It renders a `<div>` and gives the open state to its trigger,
 * indicator and content.
 *
 * Control the state with `open` and `onOpenChange`, or set `defaultOpen` and let the collapsible keep it. When the
 * content closes while the focus is inside it, the focus moves to the trigger. Native `div` props pass through, and
 * `ref` reaches the element.
 *
 * @example
 * <Collapsible.Root defaultOpen>
 *   <Collapsible.Trigger>
 *     Details
 *     <Collapsible.Indicator />
 *   </Collapsible.Trigger>
 *   <Collapsible.Content>Orders leave in two days.</Collapsible.Content>
 * </Collapsible.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const CollapsibleRoot: CollapsiblePart<CollapsibleRootProps> = Object.assign(CollapsibleRootImpl, {
  displayName: 'Collapsible.Root',
});
