'use client';

import { isValidElement, useContext, useRef, useState, type ReactElement, type Ref } from 'react';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { Portal, toReactProps, useDirection } from '@cocokits/react-core';
import { DismissLayerContext } from '../internal/dismiss-layer-context';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useRevealHighlighted } from '../internal/use-reveal-highlighted';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { useTimePickerContext } from './time-picker-context';
import { TimePickerOptions } from './time-picker-options';
import type { TimePickerContentProps, TimePickerPart, TimePickerRenderProps } from './time-picker.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [
  'id',
  'tabIndex',
  'role',
  'aria-labelledby',
  'aria-label',
  'data-state',
  'data-side',
  'data-align',
  'class',
];

function TimePickerContentLayer({
  side = 'bottom',
  align = 'start',
  children,
  render,
  ref,
  ...rest
}: TimePickerContentProps): ReactElement {
  const { open, trigger, root, anchor, contentRef, setMounted, revealTick, send, holdFocusOut, parts, theme } =
    useTimePickerContext('TimePicker.Content');
  const direction = useDirection();
  const parentLayer = useContext(DismissLayerContext);
  const layerRef = useRef<DismissLayer | null>(null);
  const [placement, setPlacement] = useState<{ side: OverlaySide; align: OverlayAlign } | null>(null);
  const resolved = placement ?? { side, align };
  const indicatorIcon = usePartIcon(timePickerAnatomy, 'optionIndicator');

  // The Root learns from this fact whether the list is in the document (`aria-controls` follows it).
  useIsomorphicLayoutEffect(() => {
    setMounted(true);
    return () => {
      setMounted(false);
    };
  }, [setMounted]);

  // The layer lives while the picker is open. Focus stays where it is, so there are no guards and no focus to return.
  useIsomorphicLayoutEffect(() => {
    if (!open || !trigger || !contentRef.current) return undefined;
    const { layer, stop } = createTriggerDismissLayer({
      trigger: () => trigger,
      inside: () => [root, anchor, contentRef.current],
      parent: () => parentLayer?.current ?? null,
      // `onOpenChange` can refuse with `details.cancel()`: the layers below then stay open as well.
      escape: (intent) => send({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event }),
      press: (intent) => send({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event }),
      holdFocusOut,
    });
    layerRef.current = layer;
    return () => {
      stop();
      layerRef.current = null;
    };
  }, [open, trigger, root, anchor, contentRef, parentLayer, send, holdFocusOut]);

  useIsomorphicLayoutEffect(() => {
    if (!open || !contentRef.current) return undefined;
    return startOverlayPosition({
      getAnchor: () => anchor ?? root,
      getContent: () => contentRef.current,
      side,
      align,
      getDirection: () => direction,
      onPlacementChange: setPlacement,
    });
  }, [open, anchor, root, side, align, direction, contentRef]);
  useRevealHighlighted(contentRef, revealTick, placement !== null);

  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const merged = useMergedRef<HTMLElement>(ref, elementRef, contentRef);
  const props = mergeProps(
    {
      ...theme.content,
      ...toReactProps(parts.content),
      'data-side': resolved.side,
      'data-align': resolved.align,
      ref: merged,
      children: children ?? <TimePickerOptions indicatorIcon={indicatorIcon} />,
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as TimePickerRenderProps;
  return (
    <DismissLayerContext.Provider value={layerRef}>
      {renderElement<TimePickerRenderProps, undefined>(render, 'div', props, undefined)}
    </DismissLayerContext.Provider>
  );
}

function TimePickerContentImpl(props: TimePickerContentProps): ReactElement {
  const { keepMounted, trigger } = useTimePickerContext('TimePicker.Content');
  return (
    <Portal open={keepMounted && trigger !== null} getTrigger={() => trigger}>
      <TimePickerContentLayer {...props} />
    </Portal>
  );
}

/**
 * The list of times. It renders a `<div role="listbox">` in the overlay container, outside the parent of the picker.
 * It renders nothing while the list is closed and on the server.
 *
 * @remarks
 * It is named like the picker. It lines up with the box of the `FormField` around the picker, else with the picker,
 * as wide as it. It flips and shifts to stay in view and reports where it is as `data-side` and `data-align`. DOM
 * focus stays where it is, and the highlighted option is the `aria-activedescendant` of the trigger. Without children
 * it draws one option for each time of the generated list or of `options`.
 *
 * To keep the list open after Escape, a press outside or a choice, call `details.cancel()` in `onOpenChange` of the
 * root. A focus leave always closes it.
 *
 * @example
 * <TimePicker.Content side="bottom" align="start" />
 * @cckPart content
 * @param props - The Content props.
 * @returns The portal, or nothing while closed.
 */
export const TimePickerContent: TimePickerPart<TimePickerContentProps> = Object.assign(TimePickerContentImpl, {
  displayName: 'TimePicker.Content',
});
