'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactElement, type RefObject } from 'react';
import {
  autocompleteAnatomy,
  autocompleteValueText,
  createAutocompleteState,
  getAutocompleteProps,
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteLabels,
  type AutocompleteOptionConfig,
  type AutocompleteParts,
  type AutocompleteState,
} from '@cocokits/machines/autocomplete';
import { useFormParticipation, useThemeAttrs } from '@cocokits/react-core';
import { hasAccessibleName, visuallyHiddenStyle } from '@cocokits/utils';
import { AutocompleteHostContext } from '../internal/autocomplete-host';
import { isDevelopment } from '../internal/dev';
import { useFormFieldContext } from '../internal/form-field-context';
import { FormHiddenInputs } from '../internal/form-hidden-inputs';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useAutocompleteConfig } from '../internal/autocomplete-config';
import { AutocompleteContext, type AutocompleteContextValue, type AutocompleteInputAria } from './autocomplete-context';
import { applyAutocompleteTransition } from './autocomplete-dispatch';
import type { AutocompleteRootComponent, AutocompleteRootProps } from './autocomplete.types';
import { useAutocompleteField } from './use-autocomplete-field';
import { useAutocompleteHighlight } from './use-autocomplete-highlight';
import {
  hostedAnchor,
  hostedFacts,
  hostedModel,
  hostedQuery,
  hostedState,
  useAutocompleteHost,
} from './use-autocomplete-host';
import { isUserValue, useAutocompleteModel, type AutocompleteModelValue } from './use-autocomplete-model';
import { useListPresence } from '../internal/use-list-presence';
import { useAutocompleteRegistry } from './use-autocomplete-registry';

const NO_ARIA: AutocompleteInputAria = { label: undefined, labelledby: undefined, describedby: undefined };

/**
 * Computes the props of every part. A hook, so that the compiler lint sees the `dispatch` it receives as a plain
 * argument: the Root keeps the latest state in a ref and `dispatch` reads it only when an event runs.
 */
function useAutocompleteParts<T>(
  state: AutocompleteState<T>,
  dispatch: (event: AutocompleteEvent) => void,
  field: Parameters<typeof getAutocompleteProps<T>>[2],
): AutocompleteParts<T> {
  return getAutocompleteProps<T>(state, dispatch, field);
}

/** What the enclosing FormField gives the Autocomplete: the ids only while it is the field's control. */
function fieldContextOf(
  field: ReturnType<typeof useFormFieldContext>,
  primary: boolean,
): Parameters<typeof getAutocompleteProps>[2] {
  return field ? { ids: primary ? field.ids : undefined, state: field.own } : undefined;
}

/** Warns in development about an Autocomplete that has no accessible name, after the Label's `for` has committed. */
function useNameWarning(inputRef: RefObject<HTMLElement | null>, inField: boolean, hosted: RefObject<boolean>): void {
  useEffect(() => {
    if (!isDevelopment()) return undefined;
    const frame = requestAnimationFrame(() => {
      if (inputRef.current && !hosted.current && !hasAccessibleName(inputRef.current)) {
        console.warn(
          `CocoKits: an Autocomplete ${inField ? 'in a FormField ' : ''}has no accessible name. Add a Label with text to its FormField, or an aria-label, or an aria-labelledby that points to an element with text, to the Autocomplete.Input.`,
        );
      }
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [inputRef, inField, hosted]);
}

function AutocompleteRootImpl<T = string, M extends boolean = false, R extends boolean = boolean>(
  props: AutocompleteRootProps<T, M, R>,
): ReactElement {
  const { multiple, filter, children } = props;
  // The `T` of a state that can hold `null` has the `null` in it; the machine gives these functions the value of an option.
  const itemToStringLabel = props.itemToStringLabel as ((value: T) => string) | undefined;
  const itemToStringValue = props.itemToStringValue as ((value: T) => string) | undefined;
  const isItemEqualToValue = props.isItemEqualToValue as ((itemValue: T, value: T) => boolean) | undefined;
  const { disabled, readOnly, required, invalid, touched, dirty, submitted, name, form } = props;
  const { host, slot: hostSlot, hostedRef, highlightRef } = useAutocompleteHost(props);
  const isMultiple = multiple === true;
  const id = useId();
  const { field, reportInputField } = useAutocompleteField();
  const theme = useThemeAttrs(autocompleteAnatomy);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const clearRef = useRef<HTMLElement | null>(null);
  const config = useAutocompleteConfig({
    requireSelection: props.requireSelection,
    autoHighlight: props.autoHighlight,
    labels: props.labels,
    optionConfig: props.optionConfig as AutocompleteRootProps['optionConfig'],
  });
  // The typed texts among the values: the functions of the author never get them.
  const [typed, setTyped] = useState<readonly string[]>([]);
  const labelOf = (value: T): string =>
    autocompleteValueText<T>({ itemToStringLabel, requireSelection: config.requireSelection, typed }, value);
  const model = useAutocompleteModel<T, M, R>(props, labelOf);
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const [inputAria, setInputAriaState] = useState<AutocompleteInputAria>(NO_ARIA);
  // The browser's message after a blocked submit; the input takes the focus then, which hides its bubble.
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);
  const [touchedState, setTouched] = useState(false);
  const [dirtyState, setDirty] = useState(false);
  const [empties, setEmpties] = useState(0);
  // The text typed since the list opened; it drives the filter.
  const [query, setQuery] = useState('');
  // An outside press is being decided, and whether the list's dismiss layer answers Escape.
  const focusOutHeld = useRef(false);
  const layerActiveRef = useRef(false);
  // The value the user just set, so that the text does not follow it a second time.
  const userValue = useRef<{ readonly value: AutocompleteModelValue<T> } | null>(null);

  const primary = useControlClaim(
    field,
    inputRef,
    'This Autocomplete gets no generated id and no description from the field, and its state does not reach the field.',
  );
  const { setValue, setText, setOpenQuietly, mountValue, mountText } = model;
  const participation = useFormParticipation({
    elementRef: inputRef,
    getValue: () => model.text,
    onReset: (event) => {
      setTouched(false);
      setDirty(false);
      setTyped([]);
      setBlockedMessage(null);
      // The list restores its own value and text; the suggestions close.
      if (hostedRef.current) {
        model.setOpen(false);
        return;
      }
      userValue.current = { value: mountValue };
      setValue(mountValue, { reason: 'form-reset', event });
      setText(mountText);
    },
  });

  const own = hostedFacts(host);
  const isDisabled = disabled === true || participation.fieldsetDisabled || own.disabled;
  const [focused, setFocused] = useFocusedFact(field, isDisabled, inputRef);
  const isReadOnly = readOnly === true || own.readOnly;
  const interactive = ![isDisabled, isReadOnly, field?.own.disabled, field?.own.readOnly].some(Boolean);
  const isOpen = model.open && interactive;
  // No user caused the close by a lock, so nobody is told; the list does not open again by itself when the lock ends.
  useIsomorphicLayoutEffect(() => {
    if (!interactive) setOpenQuietly(false);
  }, [interactive, setOpenQuietly]);
  const same = (a: T, b: T): boolean => (isItemEqualToValue ? isItemEqualToValue(a, b) : Object.is(a, b));
  const registry = useAutocompleteRegistry<T>(isOpen);
  const presence = useListPresence(isOpen);

  const baseState = createAutocompleteState<T>({
    id,
    open: isOpen,
    mounted: presence.mounted,
    items: registry.items,
    value: model.value,
    multiple: isMultiple,
    requireSelection: config.requireSelection,
    typed,
    autoHighlight: config.autoHighlight,
    isItemEqual: same,
    itemToStringLabel,
    itemToStringValue,
    hasEmpty: empties > 0,
    labelledBy: inputAria.labelledby,
    ariaLabel: inputAria.label,
    ariaDescribedBy: inputAria.describedby,
    labels: config.labels as AutocompleteLabels,
    blockedSubmit: blockedMessage !== null,
    name,
    disabled: isDisabled,
    readOnly: isReadOnly,
    required,
    invalid,
    touched: touched ?? touchedState,
    dirty: dirty ?? dirtyState,
    submitted: submitted ?? participation.submitted,
    focused,
    filter: filter === null ? false : filter,
    inputValue: model.text,
    query: hostedQuery(isOpen, query, host),
    ...hostedState<T>(host),
  });
  const highlight = useAutocompleteHighlight({ isOpen, state: baseState });
  const state: AutocompleteState<T> = { ...baseState, highlighted: isOpen ? highlight.highlighted : undefined };

  // Read by `dispatch`, which the dismissal listeners created once call.
  const latest = useRef({ state, model, host });
  useIsomorphicLayoutEffect(() => {
    latest.current = { state, model, host };
    highlightRef.current = state.open && state.highlighted !== undefined;
  });
  const { begin, set: setHighlight, reveal } = highlight;
  // While a close is told, and until React has rendered it, a focus that leaves belongs to that close.
  const closing = useRef(false);
  const dispatch = useCallback(
    (event: AutocompleteEvent): void => {
      if (closing.current && event.type === 'LIST.DISMISS') return;
      const { state: current, model: currentModel, host: currentHost } = latest.current;
      const next = transitionAutocomplete(current, event);
      if (!next) return;
      const closes = next.open?.open === false;
      closing.current ||= closes;
      try {
        applyAutocompleteTransition<T>(
          next,
          event,
          current.open,
          hostedModel(currentModel, currentHost, current.value as string[]),
          {
            changed: (value) => {
              userValue.current = { value };
              setDirty(true);
              setBlockedMessage(null);
            },
            begin,
            highlight: setHighlight,
            reveal,
            query: setQuery,
            typed: setTyped,
            focus: () => {
              inputRef.current?.focus();
            },
          },
        );
      } finally {
        if (closes)
          queueMicrotask(() => {
            closing.current = false;
          });
      }
    },
    [begin, setHighlight, reveal],
  );

  // The query goes once the list is gone: before that the options must not change.
  const { mounted } = presence;
  useIsomorphicLayoutEffect(() => {
    if (!isOpen && !mounted) setQuery('');
  }, [isOpen, mounted]);

  // A value that changes from outside (a controlled `value`) moves the text to its label; nobody is told. A value the
  // user set has moved the text already.
  const lastValue = useRef(model.value);
  // The app resets its form from code: `touched` goes back to `false`. A typed text that is no option is not in the
  // value, so the value may not change then, and the text still follows it. Never while the user is in the field.
  const lastTouched = useRef(touched);
  useIsomorphicLayoutEffect(() => {
    const user = userValue.current;
    const isReset = lastTouched.current === true && touched === false && !focused;
    userValue.current = null;
    lastTouched.current = touched;
    if (!isReset && Object.is(lastValue.current, model.value)) return;
    lastValue.current = model.value;
    if (!isReset && isUserValue(user, model.value)) return;
    if (!isMultiple) model.setTextQuietly(model.value === null ? '' : labelOf(model.value as T));
  });

  const parts = useAutocompleteParts(state, dispatch, fieldContextOf(field, primary));
  useControlReport(field, inputRef, primary, parts.control);

  const setInputRef = useCallback((element: HTMLElement | null): (() => void) => {
    const node = element as HTMLInputElement | null;
    inputRef.current = node;
    setInput(node);
    return () => {
      inputRef.current = null;
      setInput(null);
    };
  }, []);
  const setInputAria = useCallback((aria: AutocompleteInputAria) => {
    setInputAriaState((current) =>
      current.label === aria.label && current.labelledby === aria.labelledby && current.describedby === aria.describedby
        ? current
        : aria,
    );
  }, []);
  const holdFocusOut = useCallback((hold: boolean) => {
    focusOutHeld.current = hold;
  }, []);
  const isFocusOutHeld = useCallback(() => focusOutHeld.current, []);
  const setTouchedTrue = useCallback(() => {
    setTouched(true);
  }, []);
  const registerEmpty = useCallback((): (() => void) => {
    setEmpties((count) => count + 1);
    return () => {
      setEmpties((count) => count - 1);
    };
  }, []);
  useNameWarning(inputRef, field !== null, hostedRef);

  const onInvalid = (message: string): void => {
    setBlockedMessage(message);
    // The browser focuses the invalid input right after the event, so the input takes the focus back after it.
    inputRef.current?.focus();
    setTimeout(() => {
      inputRef.current?.focus();
    }, 0);
  };

  // Not memoized: `parts` holds the handlers of the current state and is a new object on every render.
  const context: AutocompleteContextValue<T> = {
    state,
    parts,
    form,
    field: fieldContextOf(field, primary),
    theme,
    open: isOpen,
    keepMounted: presence.keepMounted,
    input,
    anchor: hostedAnchor(host, primary ? field?.inputWrapper : null, input),
    clearRef,
    contentRef: presence.contentRef,
    setMounted: presence.setMounted,
    revealTick: highlight.revealTick,
    dispatch,
    setInputRef,
    setInputAria,
    reportInputField,
    setFocused,
    setOpenQuietly,
    setTouched: setTouchedTrue,
    holdFocusOut,
    isFocusOutHeld,
    layerActiveRef,
    registerEmpty,
    optionDisabled: (value) =>
      (config.optionConfig as AutocompleteOptionConfig<T> | undefined)?.({
        value,
        label: autocompleteValueText<T>({ itemToStringLabel }, value),
      }).disabled,
    groupItemKeys: registry.groupItemKeys,
    registerItem: registry.registerItem,
  };

  return (
    <AutocompleteContext value={context as unknown as AutocompleteContextValue}>
      <AutocompleteHostContext value={hostSlot}>{children}</AutocompleteHostContext>
      {blockedMessage !== null && (
        <span {...parts.validationMessage} style={visuallyHiddenStyle}>
          {blockedMessage}
        </span>
      )}
      <FormHiddenInputs input={parts.formInput} multiple={isMultiple} form={form} onInvalid={onInvalid} />
    </AutocompleteContext>
  );
}

/**
 * Holds the value, the text of the input and the open state of a text input that suggests options. It renders no element:
 * its parts, the hidden form inputs and the message of a blocked submit are rendered where it stands.
 *
 * The Label of its FormField names the input. Put the FormField around the `Autocomplete.Input` or around the Root: its Label names the input either way. Without one, add `aria-label` or `aria-labelledby` to the `Autocomplete.Input`.
 *
 * Write the parts inside it: an `Autocomplete.Input`, an optional `Autocomplete.Clear` and an `Autocomplete.Content` with `Autocomplete.Item` elements. The options mount with the list, so the list renders nothing while closed, on the server and in the first client render. The text of a value comes from `itemToStringLabel`, else `String(value)`, never from an option.
 *
 * The value is a `T` or `null`, or a list of `T` with `multiple`. A text the user typed that is no option is a value too, as a string. Set `requireSelection` to take options only. Control it with `value` and `onValueChange`, or leave it uncontrolled and set `defaultValue`. The text is its own state: control it with `inputValue` and `onInputValueChange`.
 *
 * With `name` or `required`, the Autocomplete renders hidden native inputs. Then `FormData`, constraint validation, `form` and a form reset work. The visible input never has a `name`.
 *
 * @example
 * <Autocomplete.Root defaultValue="Apple">
 *   <Autocomplete.Input aria-label="Fruit" />
 *   <Autocomplete.Clear />
 *   <Autocomplete.Content>
 *     <Autocomplete.Group>
 *       <Autocomplete.GroupLabel>Fruit</Autocomplete.GroupLabel>
 *       <Autocomplete.Item value="Apple">
 *         <Autocomplete.OptionLeading><SvgIcon iconName="heart" /></Autocomplete.OptionLeading>
 *         <Autocomplete.ItemIndicator />
 *         <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
 *         <Autocomplete.OptionDescription>Sweet and crisp</Autocomplete.OptionDescription>
 *       </Autocomplete.Item>
 *     </Autocomplete.Group>
 *     <Autocomplete.Separator />
 *     <Autocomplete.Item value="Banana">
 *       <Autocomplete.ItemIndicator />
 *       <Autocomplete.ItemText>Banana</Autocomplete.ItemText>
 *     </Autocomplete.Item>
 *     <Autocomplete.Empty>No fruit found</Autocomplete.Empty>
 *   </Autocomplete.Content>
 * </Autocomplete.Root>
 * @typeParam T - The type of the value of an option. The default is `string`.
 * @typeParam M - The type of `multiple`. `true` makes the value a list. The default is `false`.
 * @typeParam R - The type of `requireSelection`. `true` takes the typed text out of the type of the value. The default is `boolean`.
 * @cckPart root
 * @param props - The Root props.
 * @returns The parts, the hidden inputs and the message of a blocked submit.
 */
export const AutocompleteRoot: AutocompleteRootComponent = Object.assign(AutocompleteRootImpl, {
  displayName: 'Autocomplete.Root',
});
