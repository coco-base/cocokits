'use client';

import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { hasInteractiveContent } from '@cocokits/utils';
import { isDevelopment } from '../internal/dev';
import { withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { AutocompleteGroupContext, AutocompleteItemContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteItemComponent, AutocompleteItemProps } from './autocomplete-parts.types';
import type { AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['role', 'aria-selected', 'aria-disabled', 'data-selected', 'data-highlighted', 'data-disabled'];

/** The handlers the item builds from the native event, because the machine reads it. */
const HANDLERS = ['onClick', 'onPointerMove'];

function AutocompleteItemImpl<T = string>({
  value,
  disabled,
  textValue,
  id,
  ref,
  render,
  ...rest
}: AutocompleteItemProps<T>): ReactElement {
  const context = useAutocompleteContext<T>('Autocomplete.Item');
  const group = useContext(AutocompleteGroupContext);
  const key = useId();
  const element = useRef<HTMLElement | null>(null);
  const textElement = useRef<HTMLElement | null>(null);
  const isDisabled = group?.disabled === true || (disabled ?? context.optionDisabled(value) ?? false);
  const groupKey = group?.key;
  // A description part tells the option it is mounted: the option is described by it.
  const [descriptions, setDescriptions] = useState(0);
  const hasDescription = descriptions > 0;
  const registerDescription = useCallback((): (() => void) => {
    setDescriptions((count) => count + 1);
    return () => {
      setDescriptions((count) => count - 1);
    };
  }, []);
  const { registerItem } = context;

  // The Root reads the value and the text through this ref, so a new object with the same meaning (an inline
  // `value={{ ... }}`) needs no registry update. Declared first: it runs before the registration below.
  const latest = useRef({ value, textValue });
  useIsomorphicLayoutEffect(() => {
    latest.current = { value, textValue };
  });

  // Registers once per key, and again when the disabled fact or the id changes; the Root keeps the options in
  // document order.
  useIsomorphicLayoutEffect(() => {
    const node = element.current;
    if (!node) return undefined;
    return registerItem({
      key,
      element: node,
      get value() {
        return latest.current.value;
      },
      disabled: isDisabled,
      id,
      hasDescription,
      groupKey,
      get text() {
        return latest.current.textValue ?? textElement.current?.textContent ?? undefined;
      },
    });
  }, [registerItem, key, isDisabled, id, hasDescription, groupKey]);

  useEffect(() => {
    if (!isDevelopment()) return;
    if (element.current && hasInteractiveContent(element.current)) {
      console.warn(
        'CocoKits: an <Autocomplete.Item> holds a focusable or interactive element. An option is not interactive: use plain text and markup.',
      );
    }
  }, []);

  // The filter reads the text of the registered option, which is live; the option's own `hidden` follows it.
  const registered = context.state.items.find((candidate) => candidate.key === key);
  const optionProps = context.parts.option({
    key,
    value,
    disabled: isDisabled,
    hasDescription,
    text: registered?.text,
    ...(id === undefined ? {} : { id }),
  });
  const selected = optionProps['aria-selected'] === 'true';
  const itemContext = useMemo(
    () => ({
      item: { key, value, ...(id === undefined ? {} : { id }) },
      registerDescription,
      setTextElement: (node: HTMLElement | null) => {
        textElement.current = node;
      },
      selected,
    }),
    [key, value, id, registerDescription, selected],
  );
  const machine = toReactProps(optionProps);
  const props = usePartProps<AutocompleteRenderProps>({
    ours: {
      ...context.theme.option,
      ...withoutReserved(machine, HANDLERS),
      onClick: (event: { nativeEvent: Event }) => {
        optionProps.onClick(event.nativeEvent);
      },
      onPointerMove: (event: { nativeEvent: Event }) => {
        optionProps.onPointerMove(event.nativeEvent);
      },
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
    internalRef: element,
  });
  return (
    <AutocompleteItemContext value={itemContext}>
      {renderElement<AutocompleteRenderProps, undefined>(render, 'div', props, undefined)}
    </AutocompleteItemContext>
  );
}

/**
 * One choice in the list. It renders a `<div role="option">`. Put an `Autocomplete.ItemIndicator` and an `Autocomplete.ItemText` inside it, and no control.
 *
 * A press or a click chooses it, unless it is disabled. A `preventDefault()` in your own `onClick` refuses the choice. The focus stays in the input. While the text of the input does not match its text, the option is `hidden`.
 *
 * @example
 * <Autocomplete.Item value="Apple">
 *   <Autocomplete.ItemIndicator />
 *   <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
 * </Autocomplete.Item>
 * @typeParam T - The type of the value. The default is `string`.
 * @cckPart option
 * @param props - The Item props.
 * @returns The rendered option.
 */
export const AutocompleteItem: AutocompleteItemComponent = Object.assign(AutocompleteItemImpl, {
  displayName: 'Autocomplete.Item',
});
