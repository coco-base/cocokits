'use client';

import { useContext, useRef, useState, type FocusEvent, type MouseEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { focusOnPress } from '@cocokits/cdk/focus';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { selectAnatomy } from '@cocokits/machines/select';
import { Portal, toReactProps, useDirection } from '@cocokits/react-core';
import { runDismissHandlers } from '../internal/dismiss-handlers';
import { DismissLayerContext } from '../internal/dismiss-layer-context';
import { renderElement } from '../internal/render-element';
import { usePositioningOptions } from '../internal/use-positioning-options';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useRevealHighlighted } from '../internal/use-reveal-highlighted';
import { SelectClosedContext, useSelectContext, type SelectContextValue } from './select-context';
import type { SelectPart, SelectRenderProps } from './select.types';
import type { SelectContentProps } from './select-parts.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [
  'id',
  'role',
  'aria-multiselectable',
  'aria-labelledby',
  'aria-label',
  'data-state',
  'data-multiple',
  'data-side',
  'data-align',
];

/**
 * Starts the dismiss layer of the open list: Escape and a press outside reach the Content handlers and then the
 * Select, inside the layer walk, so a refusal keeps the layers below open.
 */
function useSelectDismissLayer(
  context: SelectContextValue,
  layerRef: { current: DismissLayer | null },
  parentLayer: { current: DismissLayer | null } | null,
): void {
  const { open, trigger, anchor, contentRef, dispatch, leave, layerActiveRef, contentHandlersRef } = context;
  useIsomorphicLayoutEffect(() => {
    const content = contentRef.current;
    if (!open || !trigger || !content) return undefined;
    const { layer, stop } = createTriggerDismissLayer({
      trigger: leave.focusHolder,
      inside: () => [trigger, anchor, contentRef.current],
      parent: () => parentLayer?.current ?? null,
      // `onOpenChange` can refuse too, with `details.cancel()`: the layers below then stay open as well.
      escape: (intent) => {
        runDismissHandlers(intent, contentHandlersRef.current);
        return !intent.defaultPrevented && dispatch({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event });
      },
      press: (intent, focusLeft) => {
        runDismissHandlers(intent, contentHandlersRef.current);
        return (
          !intent.defaultPrevented &&
          dispatch({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event, focusLeft })
        );
      },
      holdFocusOut: leave.holdFocusOut,
    });
    layerRef.current = layer;
    layerActiveRef.current = true;
    return () => {
      stop();
      layerRef.current = null;
      layerActiveRef.current = false;
    };
    // The layer follows the open state and the elements; the handlers are read live from the ref.
  }, [open, trigger, anchor, dispatch, parentLayer, contentRef, leave, layerActiveRef, contentHandlersRef, layerRef]);
}

function SelectContentLayer({
  side = 'bottom',
  align = 'start',
  sideOffset,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  sticky,
  hideWhenDetached,
  collisionBoundary,
  updatePositionStrategy,
  forceMount = false,
  onEscapeKeyDown,
  onPointerDownOutside,
  render,
  ref,
  ...rest
}: SelectContentProps): ReactElement {
  const context = useSelectContext<unknown>('Select.Content');
  const { open, trigger, anchor, contentRef, setMounted, revealTick, contentHandlersRef } = context;
  const { options: positioning, anchorHidden } = usePositioningOptions({
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    sticky,
    hideWhenDetached,
    collisionBoundary,
    updatePositionStrategy,
  });
  const direction = useDirection();
  const parentLayer = useContext(DismissLayerContext);
  const layerRef = useRef<DismissLayer | null>(null);
  const [placement, setPlacement] = useState<{ side: OverlaySide; align: OverlayAlign } | null>(null);
  const resolved = placement ?? { side, align };

  // The Content handlers, read live by the layer, which outlives the render that created it.
  useIsomorphicLayoutEffect(() => {
    contentHandlersRef.current = { onEscapeKeyDown, onPointerDownOutside };
  });

  // The Root learns from this fact whether the list is in the document (`aria-controls` follows it); it is false
  // on the server and before the first commit.
  useIsomorphicLayoutEffect(() => {
    setMounted(true);
    return () => {
      setMounted(false);
    };
  }, [setMounted]);

  // The layer lives while the Select is open; an exit animation after that takes no part in dismissal. Focus
  // stays on the trigger the whole time, so there are no guards and no focus to return.
  useSelectDismissLayer(context, layerRef, parentLayer);

  useIsomorphicLayoutEffect(() => {
    if (!open || !trigger || !contentRef.current) return undefined;
    return startOverlayPosition({
      getAnchor: () => anchor ?? trigger,
      getContent: () => contentRef.current,
      side,
      align,
      getDirection: () => direction,
      onPlacementChange: setPlacement,
      ...positioning,
    });
  }, [open, trigger, anchor, side, align, positioning, direction, contentRef]);

  // The Root builds the machine state, so the closed force-mounted list is hidden here, as the machine would. It has
  // no place until it opens again.
  const keptClosed = forceMount && !context.keepMounted;
  useIsomorphicLayoutEffect(() => {
    if (keptClosed) setPlacement(null);
  }, [keptClosed]);
  useRevealHighlighted(contentRef, revealTick, placement !== null);
  const machine = toReactProps({
    ...context.parts.content,
    ...(keptClosed || anchorHidden ? { hidden: true as const } : {}),
    'data-side': resolved.side,
    'data-align': resolved.align,
  });
  // A press on the options keeps the focus where it is. The header and the footer hold controls of their own: the
  // search input and your actions take the focus, in every browser. A press beside them keeps it.
  const { onMouseDown } = machine;
  const { header, footer } = selectAnatomy.classes;
  const props = usePartProps<SelectRenderProps>({
    ours: {
      ...context.theme.content,
      ...machine,
      onMouseDown: (event: MouseEvent<HTMLElement>) => {
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest(`.${header}, .${footer}`)) focusOnPress(event.nativeEvent, event.currentTarget);
        else onMouseDown(event);
      },
      onFocus: context.leave.onContentFocus,
      onBlur: (event: FocusEvent) => {
        context.leave.onContentBlur(event);
      },
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
    internalRef: contentRef,
  });
  return (
    <DismissLayerContext.Provider value={layerRef}>
      {renderElement<SelectRenderProps, undefined>(render, 'div', props, undefined)}
    </DismissLayerContext.Provider>
  );
}

/**
 * The fragment that holds the items while the list is closed: created after mount in the browser, never attached to the
 * document, so the server render and the first client render do not have it.
 */
function useClosedFragment(): DocumentFragment | null {
  const [fragment, setFragment] = useState<DocumentFragment | null>(null);
  useIsomorphicLayoutEffect(() => {
    setFragment(document.createDocumentFragment());
    return () => {
      setFragment(null);
    };
  }, []);
  return fragment;
}

function SelectContentImpl(props: SelectContentProps): ReactElement {
  const { keepMounted, trigger } = useSelectContext<unknown>('Select.Content');
  const fragment = useClosedFragment();
  const present = (keepMounted || props.forceMount === true) && trigger !== null;
  return (
    <>
      <Portal open={present} getTrigger={() => trigger}>
        <SelectContentLayer {...props} />
      </Portal>
      {!present &&
        fragment &&
        createPortal(<SelectClosedContext value>{props.children}</SelectClosedContext>, fragment)}
    </>
  );
}

/**
 * The list of items. It renders a `<div role="listbox">` in the overlay container, outside the parent of the Select. It renders nothing in the document while the Select is closed, unless `forceMount` is set.
 *
 * It opens on `side` and `align`, and flips and shifts to stay in view. It reports where it is as `data-side` and `data-align`. The focus stays on the trigger; the highlighted item is its `aria-activedescendant`. Put `Select.Item`, `Select.Group` and `Select.Separator` elements inside it.
 *
 * To keep the list open, use `onEscapeKeyDown` and `onPointerDownOutside` with `event.preventDefault()`, or `details.cancel()` in `onOpenChange`. A focus leave is never refused: it chooses the highlighted item of a single Select and closes the list.
 *
 * @remarks
 * After mount, a closed list renders its items into a `DocumentFragment` that is never attached to the document. The trigger then shows the text of the selected item. No listbox, option or option id is in the page, and none on the server.
 *
 * @example
 * <Select.Content side="bottom">
 *   <Select.Item value="Cake">
 *     <Select.ItemIndicator />
 *     <Select.ItemText>Cake</Select.ItemText>
 *   </Select.Item>
 * </Select.Content>
 * @cckPart content
 * @param props - The Content props.
 * @returns The portal, or nothing while closed.
 */
export const SelectContent: SelectPart<SelectContentProps> = Object.assign(SelectContentImpl, {
  displayName: 'Select.Content',
});
