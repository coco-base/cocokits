'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteOptionLeadingProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function AutocompleteOptionLeadingImpl({ render, ref, ...rest }: AutocompleteOptionLeadingProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.OptionLeading');
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.optionLeading, ...toReactProps(context.parts.optionLeading) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The decorative content before the text of an option, such as an icon or an avatar. It renders a
 * `<span aria-hidden="true">` inside `Autocomplete.Item`, so the text of the option names the option.
 *
 * @example
 * <Autocomplete.Item value="house">
 *   <Autocomplete.OptionLeading>
 *     <SvgIcon iconName="house" />
 *   </Autocomplete.OptionLeading>
 *   <Autocomplete.ItemText>House</Autocomplete.ItemText>
 * </Autocomplete.Item>
 * @cckPart optionLeading
 * @param props - The OptionLeading props.
 * @returns The rendered element.
 */
export const AutocompleteOptionLeading: AutocompletePart<AutocompleteOptionLeadingProps> = Object.assign(
  AutocompleteOptionLeadingImpl,
  { displayName: 'Autocomplete.OptionLeading' },
);
