'use client';

import { useContext, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { AutocompleteGroupContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteGroupLabelProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['id'];

function AutocompleteGroupLabelImpl({ render, ref, ...rest }: AutocompleteGroupLabelProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.GroupLabel');
  const group = useContext(AutocompleteGroupContext);
  if (group === null)
    throw new Error('CocoKits: <Autocomplete.GroupLabel> must be placed within <Autocomplete.Group>.');
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.optionGroupLabel, ...toReactProps(context.parts.optionGroupLabel(group)) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * The label of a group. It renders a `<div>` that the group refers to with `aria-labelledby`. Its content is text or
 * markup, and no control.
 *
 * @example
 * <Autocomplete.GroupLabel>Citrus</Autocomplete.GroupLabel>
 * @cckPart optionGroupLabel
 * @param props - The GroupLabel props.
 * @returns The rendered label.
 */
export const AutocompleteGroupLabel: AutocompletePart<AutocompleteGroupLabelProps> = Object.assign(
  AutocompleteGroupLabelImpl,
  { displayName: 'Autocomplete.GroupLabel' },
);
