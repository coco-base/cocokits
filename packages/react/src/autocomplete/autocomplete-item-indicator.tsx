'use client';

import { useContext, type ReactElement } from 'react';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { AutocompleteItemContext, useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteItemIndicatorProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function AutocompleteItemIndicatorImpl({
  render,
  ref,
  children,
  ...rest
}: AutocompleteItemIndicatorProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.ItemIndicator');
  const selected = useContext(AutocompleteItemContext)?.selected === true;
  const iconName = usePartIcon(autocompleteAnatomy, 'optionIndicator', children, selected);
  const props = usePartProps<AutocompleteRenderProps>({
    ours: {
      ...context.theme.optionIndicator,
      ...toReactProps(context.parts.optionIndicator),
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The mark that shows an option is selected: a check, or a box with `multiple`. It renders a
 * `<span aria-hidden="true">`. While its option is selected it holds an icon drawn with `SvgIcon`.
 *
 * @remarks
 * The icon is your content, else the icon the theme names in `components.autocomplete.icons`, else the default
 * `check`. Its look comes from the theme and from the `data-selected` of the option.
 *
 * @example
 * <Autocomplete.ItemIndicator />
 * @cckPart optionIndicator
 * @param props - The ItemIndicator props.
 * @returns The rendered indicator.
 */
export const AutocompleteItemIndicator: AutocompletePart<AutocompleteItemIndicatorProps> = Object.assign(
  AutocompleteItemIndicatorImpl,
  { displayName: 'Autocomplete.ItemIndicator' },
);
