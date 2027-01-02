'use client';

import { useContext, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { getAutocompleteProps } from '@cocokits/machines/autocomplete';
import { Portal, toReactProps, useDirection } from '@cocokits/react-core';
import { DismissLayerContext } from '../internal/dismiss-layer-context';
import { withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useRevealHighlighted } from '../internal/use-reveal-highlighted';
import { useAutocompleteContext, type AutocompleteContextValue } from './autocomplete-context';
import type { AutocompleteContentProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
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
  'data-empty',
  'data-side',
  'data-align',
];

/**
 * Starts the dismiss layer of the open list: Escape and a press outside close it, inside the layer walk, so a dialog
 * around the Autocomplete stays open on the Escape that closes the list.
 */
function useAutocompleteDismissLayer(
  context: AutocompleteContextValue,
  layerRef: { current: DismissLayer | null },
  parentLayer: { current: DismissLayer | null } | null,
): void {
  const { open, input, anchor, clearRef, contentRef, dispatch, holdFocusOut, layerActiveRef } = context;
  useIsomorphicLayoutEffect(() => {
    const content = contentRef.current;
    if (!open || !input || !content) return undefined;
    const { layer, stop } = createTriggerDismissLayer({
      trigger: () => input,
      inside: () => [input, anchor, clearRef.current, contentRef.current],
      parent: () => parentLayer?.current ?? null,
      escape: (intent) => {
        dispatch({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event });
        return true;
      },
      press: (intent) => {
        dispatch({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event });
        return true;
      },
      holdFocusOut,
    });
    layerRef.current = layer;
    layerActiveRef.current = true;
    return () => {
      stop();
      layerRef.current = null;
      layerActiveRef.current = false;
    };
    // The layer follows the open state and the elements; the handlers are read live.
  }, [open, input, anchor, dispatch, parentLayer, clearRef, contentRef, holdFocusOut, layerActiveRef, layerRef]);
}

function AutocompleteContentLayer({
  side = 'bottom',
  align = 'start',
  render,
  ref,
  ...rest
}: AutocompleteContentProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Content');
  const { open, input, anchor, contentRef, setMounted, revealTick, state, dispatch, field } = context;
  const direction = useDirection();
  const parentLayer = useContext(DismissLayerContext);
  const layerRef = useRef<DismissLayer | null>(null);
  const [placement, setPlacement] = useState<{ side: OverlaySide; align: OverlayAlign } | null>(null);
  const resolved = placement ?? { side, align };

  // The Root learns from this fact whether the list is in the document (`aria-controls` follows it); it is false
  // on the server and before the first commit.
  useIsomorphicLayoutEffect(() => {
    setMounted(true);
    return () => {
      setMounted(false);
    };
  }, [setMounted]);

  // The layer lives while the Autocomplete is open; an exit animation after that takes no part in dismissal. Focus
  // stays in the input the whole time, so there are no guards and no focus to return.
  useAutocompleteDismissLayer(context, layerRef, parentLayer);

  useIsomorphicLayoutEffect(() => {
    if (!open || !input || !contentRef.current) return undefined;
    return startOverlayPosition({
      getAnchor: () => anchor ?? input,
      getContent: () => contentRef.current,
      side,
      align,
      getDirection: () => direction,
      onPlacementChange: setPlacement,
    });
  }, [open, input, anchor, side, align, direction, contentRef]);
  useRevealHighlighted(contentRef, revealTick, placement !== null);

  // The list is named by its own `aria-label` or `aria-labelledby`, else like the input.
  const { content } = getAutocompleteProps(
    {
      ...state,
      listAriaLabel: typeof rest['aria-label'] === 'string' ? rest['aria-label'] : undefined,
      listLabelledBy: typeof rest['aria-labelledby'] === 'string' ? rest['aria-labelledby'] : undefined,
    },
    dispatch,
    field,
  );
  const machine = toReactProps({ ...content, 'data-side': resolved.side, 'data-align': resolved.align });
  const props = usePartProps<AutocompleteRenderProps>({
    ours: {
      ...context.theme.content,
      ...withoutReserved(machine, ['onMouseDown']),
      onMouseDown: (event: MouseEvent<HTMLElement>) => {
        content.onMouseDown(event.nativeEvent);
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
      {renderElement<AutocompleteRenderProps, undefined>(render, 'div', props, undefined)}
    </DismissLayerContext.Provider>
  );
}

function AutocompleteContentImpl(props: AutocompleteContentProps): ReactElement {
  const { keepMounted, input } = useAutocompleteContext<unknown>('Autocomplete.Content');
  return (
    <Portal open={keepMounted && input !== null} getTrigger={() => input}>
      <AutocompleteContentLayer {...props} />
    </Portal>
  );
}

/**
 * The list of options. It renders a `<div role="listbox">` in the overlay container, outside the parent of the Autocomplete. It renders nothing while the list is closed, on the server and in the first client render, so the options mount with the list.
 *
 * It lines up with the field box when the Autocomplete is in a `FormField`, else with the input, and has the width of that anchor. It opens on `side` and `align`, and flips and shifts to stay in view. It reports where it is as `data-side` and `data-align`. The focus stays in the input; the highlighted option is its `aria-activedescendant`. Put `Autocomplete.Item`, `Autocomplete.Group`, `Autocomplete.Separator` and `Autocomplete.Empty` elements inside it.
 *
 * Without an `Autocomplete.Empty`, the list is `hidden` while no option matches.
 *
 * @example
 * <Autocomplete.Content side="bottom">
 *   <Autocomplete.Item value="Apple">
 *     <Autocomplete.ItemIndicator />
 *     <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
 *   </Autocomplete.Item>
 * </Autocomplete.Content>
 * @cckPart content
 * @param props - The Content props.
 * @returns The portal, or nothing while closed.
 */
export const AutocompleteContent: AutocompletePart<AutocompleteContentProps> = Object.assign(AutocompleteContentImpl, {
  displayName: 'Autocomplete.Content',
});
