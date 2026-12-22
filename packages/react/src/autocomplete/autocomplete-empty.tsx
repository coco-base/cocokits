'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteEmptyProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['role'];

function AutocompleteEmptyImpl({ render, ref, ...rest }: AutocompleteEmptyProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Empty');
  const { registerEmpty } = context;
  // The list stays visible while no option matches, because it holds this part.
  useIsomorphicLayoutEffect(() => registerEmpty(), [registerEmpty]);
  const shown = context.parts.content['data-empty'] !== undefined;
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.empty, ...toReactProps(context.parts.empty) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  // The live region exists while the list is open, so its text is inserted when nothing matches.
  return renderElement<AutocompleteRenderProps, undefined>(
    render,
    'div',
    { ...props, children: shown ? rest.children : undefined },
    undefined,
  );
}

/**
 * What the list says while no option matches the text of the input. It renders a `<div role="status">` inside `Autocomplete.Content`.
 *
 * @remarks
 * A screen reader announces it politely. While it is there, the list stays open and shows it when nothing matches. Without it, the list hides when nothing matches.
 *
 * The element is there while the list is open, and empty while an option matches. Its text is inserted when nothing matches, so the announcement fires.
 *
 * @example
 * <Autocomplete.Empty>No fruit found</Autocomplete.Empty>
 * @cckPart empty
 * @param props - The Empty props.
 * @returns The rendered element, empty while an option matches.
 */
export const AutocompleteEmpty: AutocompletePart<AutocompleteEmptyProps> = Object.assign(AutocompleteEmptyImpl, {
  displayName: 'Autocomplete.Empty',
});
