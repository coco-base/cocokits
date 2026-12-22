'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteSeparatorProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function AutocompleteSeparatorImpl({ render, ref, ...rest }: AutocompleteSeparatorProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Separator');
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.separator, ...toReactProps(context.parts.separator) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * A line between options or groups. It renders a `<div aria-hidden="true">`. Keys never stop on it.
 *
 * @example
 * <Autocomplete.Separator />
 * @cckPart separator
 * @param props - The Separator props.
 * @returns The rendered separator.
 */
export const AutocompleteSeparator: AutocompletePart<AutocompleteSeparatorProps> = Object.assign(
  AutocompleteSeparatorImpl,
  { displayName: 'Autocomplete.Separator' },
);
