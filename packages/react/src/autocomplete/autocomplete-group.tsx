'use client';

import { useId, useMemo, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { AutocompleteGroupContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteGroupProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['role', 'aria-labelledby', 'aria-disabled', 'data-disabled'];

function AutocompleteGroupImpl({ disabled = false, render, ref, ...rest }: AutocompleteGroupProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Group');
  const key = useId();
  const group = useMemo(() => ({ key, disabled }), [key, disabled]);
  // The group hides while the text matches none of its options.
  const itemKeys = context.groupItemKeys(key);
  const props = usePartProps<AutocompleteRenderProps>({
    ours: { ...context.theme.optionGroup, ...toReactProps(context.parts.optionGroup({ ...group, itemKeys })) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return (
    <AutocompleteGroupContext value={group}>
      {renderElement<AutocompleteRenderProps, undefined>(render, 'div', props, undefined)}
    </AutocompleteGroupContext>
  );
}

/**
 * A group of options with a label. It renders a `<div role="group">` that its `Autocomplete.GroupLabel` names.
 *
 * @remarks
 * Disabling the group disables every option in it. It hides while the text matches none of its options.
 *
 * @example
 * <Autocomplete.Group>
 *   <Autocomplete.GroupLabel>Citrus</Autocomplete.GroupLabel>
 *   <Autocomplete.Item value="Lemon">
 *     <Autocomplete.ItemText>Lemon</Autocomplete.ItemText>
 *   </Autocomplete.Item>
 * </Autocomplete.Group>
 * @cckPart optionGroup
 * @param props - The Group props.
 * @returns The rendered group.
 */
export const AutocompleteGroup: AutocompletePart<AutocompleteGroupProps> = Object.assign(AutocompleteGroupImpl, {
  displayName: 'Autocomplete.Group',
});
