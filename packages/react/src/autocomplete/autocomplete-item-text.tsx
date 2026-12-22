'use client';

import { useContext, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { AutocompleteItemContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteItemTextProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

function AutocompleteItemTextImpl({ render, ref, ...rest }: AutocompleteItemTextProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.ItemText');
  const item = useContext(AutocompleteItemContext);
  if (item === null) throw new Error('CocoKits: <Autocomplete.ItemText> must be placed within <Autocomplete.Item>.');
  // The option reads the text of this element for the filter; the element is not a label the Root renders.
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.optionContent, ...toReactProps(context.parts.optionContent) },
    rest,
    reserved: [],
    ref,
    render,
    internalRef: item.setTextElement,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The text of an option. It renders a `<span>`. The filter matches its text, unless the option has a `textValue`.
 *
 * @example
 * <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
 * @cckPart optionContent
 * @param props - The ItemText props.
 * @returns The rendered text.
 */
export const AutocompleteItemText: AutocompletePart<AutocompleteItemTextProps> = Object.assign(
  AutocompleteItemTextImpl,
  { displayName: 'Autocomplete.ItemText' },
);
