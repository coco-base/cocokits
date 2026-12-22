'use client';

import { useContext, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { AutocompleteItemContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteOptionDescriptionProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; the option's `aria-describedby` points at `id`. */
const RESERVED = ['id'];

function AutocompleteOptionDescriptionImpl({ render, ref, ...rest }: AutocompleteOptionDescriptionProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.OptionDescription');
  const item = useContext(AutocompleteItemContext);
  if (item === null) {
    throw new Error('CocoKits: <Autocomplete.OptionDescription> must be placed within <Autocomplete.Item>.');
  }
  const { registerDescription } = item;
  // The option is described by this part while it is mounted.
  useIsomorphicLayoutEffect(() => registerDescription(), [registerDescription]);
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.optionDescription, ...toReactProps(context.parts.optionDescription(item.item)) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * A smaller text under the text of an option, such as a hint. It renders a `<span>` inside `Autocomplete.Item`. The
 * option points to it with `aria-describedby` while it is mounted, so a screen reader reads it after the option.
 *
 * @example
 * <Autocomplete.Item value="apple">
 *   <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
 *   <Autocomplete.OptionDescription>Sweet and crisp</Autocomplete.OptionDescription>
 * </Autocomplete.Item>
 * @cckPart optionDescription
 * @param props - The OptionDescription props.
 * @returns The rendered span.
 */
export const AutocompleteOptionDescription: AutocompletePart<AutocompleteOptionDescriptionProps> = Object.assign(
  AutocompleteOptionDescriptionImpl,
  { displayName: 'Autocomplete.OptionDescription' },
);
