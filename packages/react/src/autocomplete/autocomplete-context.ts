'use client';

import { createContext, useContext, type Context, type RefObject } from 'react';
import type {
  autocompleteAnatomy,
  AutocompleteEvent,
  AutocompleteParts,
  AutocompleteState,
} from '@cocokits/machines/autocomplete';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import type { SelectItem } from '@cocokits/machines/select';
import type { ThemeAttrsByPart } from '@cocokits/shared';
import type { FormFieldContextValue } from '../internal/form-field-context';
import type { AutocompleteItemRegistration } from './autocomplete-registry.types';

/** The `aria-*` attributes the input was given; the list takes its name from them. */
export interface AutocompleteInputAria {
  readonly label: string | undefined;
  readonly labelledby: string | undefined;
  readonly describedby: string | undefined;
}

/** What the Root gives its input, clear part, list, options and groups. */
export interface AutocompleteContextValue<T = unknown> {
  /** The state the machine reads, without the input's own `aria-*`. */
  readonly state: AutocompleteState<T>;
  /** The props of every part, from the machine (the input and the list compute theirs again with their own `aria-*`). */
  readonly parts: AutocompleteParts<T>;
  /** The id of the form the hidden inputs belong to. */
  readonly form: string | undefined;
  /** What the enclosing FormField gives the Autocomplete. */
  readonly field: FormFieldControlContext | undefined;
  /** The theme attributes of every part. */
  readonly theme: ThemeAttrsByPart<typeof autocompleteAnatomy>;
  /** Whether the list is open. */
  readonly open: boolean;
  /** Whether the list must be rendered: open, or closed with its exit animation still running. */
  readonly keepMounted: boolean;
  /** The input element, `null` until it is attached. */
  readonly input: HTMLInputElement | null;
  /** The element the list lines up with: the FormField's input wrapper, else the input. */
  readonly anchor: HTMLElement | null;
  /** The clear part element, which is inside the Autocomplete: a press on it does not close the list. */
  readonly clearRef: RefObject<HTMLElement | null>;
  /** The list element, for the exit animation. */
  readonly contentRef: RefObject<HTMLDivElement | null>;
  /** Reports whether the list is in the document. */
  readonly setMounted: (mounted: boolean) => void;
  /** Goes up for each request to scroll the highlighted option into view; the list answers once it is placed. */
  readonly revealTick: number;
  /** Sends a machine event; the Root decides the changes and reports them. */
  readonly dispatch: (event: AutocompleteEvent) => void;
  /** The ref callback that attaches the input to the Root. */
  readonly setInputRef: (node: HTMLElement | null) => () => void;
  /** Tells the Root which `aria-*` the input was given. */
  readonly setInputAria: (aria: AutocompleteInputAria) => void;
  /** Tells the Root which FormField stands nearest around the input (`null` when none, or on unmount). Internal. */
  readonly reportInputField: (field: FormFieldContextValue | null) => void;
  /** Records whether the input has focus. */
  readonly setFocused: (focused: boolean) => void;
  /** Changes the open state without a report. */
  readonly setOpenQuietly: (open: boolean) => void;
  /** Records that the user has left the input. */
  readonly setTouched: () => void;
  /** Holds back the close a focus move would cause while an outside press is decided. */
  readonly holdFocusOut: (hold: boolean) => void;
  /** Whether an outside press is being decided. */
  readonly isFocusOutHeld: () => boolean;
  /** Whether the list's dismiss layer is active, so it answers Escape. */
  readonly layerActiveRef: RefObject<boolean>;
  /** Tells the Root an empty part is mounted; returns the function that tells it the part is gone. */
  readonly registerEmpty: () => () => void;
  /** Whether the config or the root disables an option, from its value. */
  readonly optionDisabled: (value: T) => boolean | undefined;
  /** The keys of the options of one group, so the group hides while the text matches none of them. */
  readonly groupItemKeys: (groupKey: string) => readonly string[];
  /** Registers (or updates) an option; returns the function that removes it. */
  readonly registerItem: (item: AutocompleteItemRegistration<T>) => () => void;
}

/** The context of the Root. */
export const AutocompleteContext: Context<AutocompleteContextValue | null> =
  createContext<AutocompleteContextValue | null>(null);

/** The group around an option: its registration key (for the label id) and whether it is disabled. */
export interface AutocompleteGroupContextValue {
  readonly key: string;
  readonly disabled: boolean;
}

/** The context of a group; `null` outside a group. */
export const AutocompleteGroupContext: Context<AutocompleteGroupContextValue | null> =
  createContext<AutocompleteGroupContextValue | null>(null);

/** What an option gives its parts. */
export interface AutocompleteItemContextValue {
  /** The option as the machine knows it: the key and the value that ids and descriptions derive from. */
  readonly item: SelectItem<unknown>;
  /** Tells the option a description part is mounted; returns the function that tells it the part is gone. */
  readonly registerDescription: () => () => void;
  /** Tells the option which element holds its text; `null` on unmount. */
  readonly setTextElement: (element: HTMLElement | null) => void;
  /** Whether the option is selected; the indicator draws its mark only while it is. */
  readonly selected: boolean;
}

/** The context of an option; `null` outside an option. */
export const AutocompleteItemContext: Context<AutocompleteItemContextValue | null> =
  createContext<AutocompleteItemContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Autocomplete.Item`.
 * @returns The context.
 * @throws When the part is not inside an `Autocomplete.Root`.
 */
export function useAutocompleteContext<T>(part: string): AutocompleteContextValue<T> {
  const context = useContext(AutocompleteContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Autocomplete.Root>.`);
  return context as AutocompleteContextValue<T>;
}
