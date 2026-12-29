'use client';

import {
  useContext,
  useRef,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { trackLabelActivation, type LabelActivation } from '@cocokits/cdk/form-control';
import { getAutocompleteProps } from '@cocokits/machines/autocomplete';
import { toReactProps } from '@cocokits/react-core';
import { AutocompleteHostedInputContext } from '../internal/autocomplete-host';
import { useFormFieldContext } from '../internal/form-field-context';
import { FieldZoneContext } from '../internal/use-field-control';
import { withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { heardBlurProps } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useAutocompleteContext } from './autocomplete-context';
import type { AutocompleteInputProps } from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRenderProps } from './autocomplete.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns, with the author's `aria-*` merged in; a consumer value can never replace them. */
const RESERVED = [
  'id',
  'role',
  'aria-autocomplete',
  'aria-haspopup',
  'aria-expanded',
  'aria-controls',
  'aria-activedescendant',
  'aria-labelledby',
  'aria-label',
  'aria-describedby',
  'aria-required',
  'aria-invalid',
  'autoComplete',
  'data-state',
];

/** The handlers the input builds from the native event, because the machine reads it. */
const HANDLERS = ['onInput', 'onClick', 'onKeyDown', 'onBlur'];

const stringOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

function AutocompleteInputImpl({ render, ref, ...rest }: AutocompleteInputProps): ReactElement {
  const context = useAutocompleteContext<unknown>('Autocomplete.Input');
  const { state, field, dispatch, setInputAria, setFocused, setTouched, isFocusOutHeld, layerActiveRef } = context;
  // A Chip list that hosts the input keeps its id, description and native state, and the input shows two `data-*` and no theme attribute.
  const hosted = useContext(AutocompleteHostedInputContext);
  // The FormField nearest around the input is the Autocomplete's field, unless a Chip list hosts the input or it stands in a zone.
  const near = useFormFieldContext();
  const inZone = useContext(FieldZoneContext);
  const own = hosted || inZone ? null : near;
  const { reportInputField } = context;
  useIsomorphicLayoutEffect(() => {
    reportInputField(own);
    return () => {
      reportInputField(null);
    };
  }, [reportInputField, own]);
  const label = stringOf(rest['aria-label']);
  const labelledby = stringOf(rest['aria-labelledby']);
  const describedby = stringOf(rest['aria-describedby']);

  // The list takes the name of the input, and the field's description joins the author's: the Root needs them.
  useIsomorphicLayoutEffect(() => {
    setInputAria({ label, labelledby, describedby });
  }, [setInputAria, label, labelledby, describedby]);

  // The input computes its own props with its own `aria-*`, so the first render (the server's too) carries them.
  const { input } = getAutocompleteProps(
    { ...state, ariaLabel: label, labelledBy: labelledby, ariaDescribedBy: describedby },
    dispatch,
    // Before the Root has the field (the first render, the server's too) the input uses its own ids, so its id is the Label's `for`.
    field ?? (own ? { ids: own.ids, state: own.own } : undefined),
  );

  // A click that a label of the field forwards to the input must not open the list.
  const labelActivation = useRef<LabelActivation | null>(null);
  const element = context.input;
  useIsomorphicLayoutEffect(() => {
    if (!element) return undefined;
    const created = trackLabelActivation(element);
    labelActivation.current = created;
    return () => {
      created.destroy();
      labelActivation.current = null;
    };
  }, [element]);

  const props = usePartProps<AutocompleteRenderProps>({
    ours: {
      // A hosted input is the text box of the host, so it takes no theme attribute of this part.
      ...(!hosted && context.theme.input),
      ...withoutReserved(toReactProps(input), HANDLERS),
      ...(hosted && {
        ...hosted,
        'data-multiple': '',
        'data-disabled': undefined,
        'data-readonly': undefined,
        'data-required': undefined,
        'data-invalid': undefined,
      }),
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        input.onInput(event.nativeEvent);
      },
      onClick: (event: MouseEvent<HTMLInputElement>) => {
        if (labelActivation.current?.consume()) return;
        input.onClick(event.nativeEvent);
      },
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        // The list's dismiss layer answers Escape, so that a dialog around it stays open.
        if (event.key === 'Escape' && state.open && layerActiveRef.current) return;
        input.onKeyDown(event.nativeEvent);
      },
      ...heardBlurProps,
      onFocus: () => {
        setFocused(true);
      },
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        // The browser can take the focus before the Root knows that its fieldset is disabled. No user left the list.
        if (event.currentTarget.matches(':disabled')) context.setOpenQuietly(false);
        else if (!isFocusOutHeld()) input.onBlur(event.nativeEvent);
        setFocused(false);
        setTouched();
      },
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
    internalRef: context.setInputRef,
  });
  return renderElement<AutocompleteRenderProps, undefined>(render, 'input', props, undefined);
}

/**
 * The text input. It renders a native `<input>` with the role `combobox`. The focus stays in it while the list is open.
 *
 * @remarks
 * It sets `aria-expanded`, `aria-autocomplete="list"`, `aria-haspopup="listbox"`, `autocomplete="off"` and, while the list is mounted, `aria-controls`. While an option is highlighted, `aria-activedescendant` names it.
 *
 * Name it with the label of a `FormField` (around the Input or around the Root), or with `aria-label` or `aria-labelledby`. The list gets the same name. `aria-describedby` joins the ids of the field. Native input props pass through, and `ref` reaches the element. It never has a `name`: the hidden inputs of the root carry the value.
 *
 * A press, typing, `ArrowDown` and `ArrowUp` open the list. Focus does not.
 *
 * @example
 * <Autocomplete.Input aria-label="Fruit" placeholder="Search a fruit" />
 * @cckPart input
 * @param props - The Input props.
 * @returns The rendered input.
 */
export const AutocompleteInput: AutocompletePart<AutocompleteInputProps> = Object.assign(AutocompleteInputImpl, {
  displayName: 'Autocomplete.Input',
});
