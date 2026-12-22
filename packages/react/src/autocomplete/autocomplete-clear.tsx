'use client';

import type { MouseEvent, ReactElement } from 'react';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { toReactProps } from '@cocokits/react-core';
import { withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteClearProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['type', 'tabIndex', 'aria-label', 'hidden', 'disabled', 'data-disabled'];

function AutocompleteClearImpl({ render, ref, children, ...rest }: AutocompleteClearProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Clear');
  const { clear } = context.parts;
  const iconName = usePartIcon(autocompleteAnatomy, 'clear', children);
  const props = usePartProps<AutocompleteRenderProps>({
    ours: {
      ...context.theme.clear,
      ...withoutReserved(toReactProps(clear), ['onClick']),
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        clear.onClick(event.nativeEvent);
      },
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
    internalRef: context.clearRef,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'button', props, undefined);
}

/**
 * The button that empties the value and the text of the input. It renders a `<button type="button">`. It is `hidden` while there is nothing to clear.
 *
 * @remarks
 * It is not a tab stop: a single value is cleared by emptying the text. A press moves the focus to the input and leaves the list as it is.
 *
 * Its accessible name is `labels.clear`. It holds the icon the theme names in `components.autocomplete.icons`, else the default `close`, unless you give it content.
 *
 * @example
 * <Autocomplete.Clear />
 * @cckPart clear
 * @param props - The Clear props.
 * @returns The rendered button.
 */
export const AutocompleteClear: AutocompletePart<AutocompleteClearProps> = Object.assign(AutocompleteClearImpl, {
  displayName: 'Autocomplete.Clear',
});
