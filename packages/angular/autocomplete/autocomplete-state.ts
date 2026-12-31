import { computed, linkedSignal, type Signal, type WritableSignal } from '@angular/core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { FormFieldControlContext, FormFieldControlProps } from '@cocokits/machines/form-field';
import {
  autocompleteValueText,
  createAutocompleteState,
  getAutocompleteProps,
  type AutocompleteEvent,
  type AutocompleteParts,
  type AutocompleteState,
} from '@cocokits/machines/autocomplete';
import type { CckAutocompleteHost } from './autocomplete-host';
import type { AutocompletePanelView } from './autocomplete-types';

/** What {@link createAutocompleteStateSignals} reads from the input directive. @internal */
export interface AutocompleteStateInputs {
  readonly panel: Signal<AutocompletePanelView>;
  /** The facts every form control tracks: disabled, read-only, required, touched and so on. */
  readonly facts: Signal<Omit<FormFieldControlProps, 'id' | 'filled'>>;
  readonly fieldContext: Signal<FormFieldControlContext | undefined>;
  readonly id: string;
  readonly isOpen: Signal<boolean>;
  readonly mounted: Signal<boolean>;
  readonly highlighted: Signal<string | undefined>;
  readonly value: Signal<unknown>;
  readonly text: Signal<string>;
  readonly query: Signal<string>;
  /** The typed texts among the values: the functions of the author never get them. */
  readonly typed: Signal<readonly string[]>;
  readonly itemToStringValue: Signal<(value: never) => string>;
  readonly ariaLabel: Signal<string | undefined>;
  readonly ariaLabelledBy: Signal<string | undefined>;
  readonly placement: Signal<{ side: OverlaySide; align: OverlayAlign } | null>;
  readonly blockedSubmit: Signal<boolean>;
  /**
   * The host of the input, if a Chip list hosts it. The value is the host's texts, the input always behaves as
   * `multiple`, keeps its text on a close and compares by identity, and a typed query follows the text of the host.
   */
  readonly host?: CckAutocompleteHost | null | undefined;
  /** Applies a machine event. */
  readonly send: (event: AutocompleteEvent) => void;
}

/**
 * The machine state of an Autocomplete worked out from its signals, and the props of every part. Call it in an
 * injection context.
 *
 * @param o - The signals of the input directive and its panel.
 * @returns The state and the props.
 * @internal
 */
export function createAutocompleteStateSignals(o: AutocompleteStateInputs): {
  readonly state: Signal<AutocompleteState<unknown>>;
  readonly parts: Signal<AutocompleteParts<unknown>>;
} {
  const items = computed(() => {
    const panel = o.panel();
    panel._labelVersion();
    return panel._options().map((option) => ({
      key: option.key,
      value: option.value(),
      id: option.id(),
      hasDescription: option.hasDescription(),
      get label() {
        return option.label();
      },
      disabled: option.disabled(),
    }));
  });

  const state = computed<AutocompleteState<unknown>>(() => {
    const panel = o.panel();
    const config = panel._config();
    const placement = o.placement();
    const host = o.host ?? null;
    return createAutocompleteState<unknown>({
      ...o.facts(),
      id: o.id,
      open: o.isOpen(),
      mounted: o.mounted(),
      items: items(),
      highlighted: o.highlighted(),
      value: host ? host.texts() : o.value(),
      multiple: panel.multiple() || host !== null,
      keepTextOnClose: host ? true : undefined,
      isItemEqual: host ? Object.is : (panel.compareWith() as (a: unknown, b: unknown) => boolean),
      itemToStringLabel: panel.displayWith() as ((value: unknown) => string) | undefined,
      itemToStringValue: o.itemToStringValue() as (value: unknown) => string,
      filter: panel.filter(),
      query: host && o.isOpen() && o.query() !== '' ? host.text() : o.query(),
      inputValue: o.text(),
      requireSelection: config.requireSelection,
      typed: o.typed(),
      autoHighlight: config.autoActiveFirstOption,
      hasEmpty: panel._empties() > 0,
      labels: config.labels,
      labelledBy: o.ariaLabelledBy(),
      ariaLabel: o.ariaLabel(),
      listLabelledBy: panel.ariaLabelledBy(),
      listAriaLabel: panel.ariaLabel(),
      side: placement?.side ?? panel.side(),
      align: placement?.align ?? panel.align(),
      blockedSubmit: o.blockedSubmit(),
    });
  });

  const parts = computed(() => getAutocompleteProps(state(), o.send, o.fieldContext()));
  return { state, parts };
}

/**
 * The text of a value: its label, or `''` with `multiple`, where the text is only the search text.
 *
 * @param panel - The panel of the input.
 * @param value - The value.
 * @param typed - The typed texts among the values.
 * @returns The text.
 * @internal
 */
export function autocompleteTextOf(panel: AutocompletePanelView, value: unknown, typed: readonly string[]): string {
  if (panel.multiple()) return '';
  return autocompleteValueText(
    {
      itemToStringLabel: panel.displayWith() as ((value: unknown) => string) | undefined,
      requireSelection: panel._config().requireSelection,
      typed,
    },
    value,
  );
}

/**
 * The open state of the list. A lock closes the list with no report, and the list stays closed when the lock ends.
 *
 * @param interactive - Whether the input reacts to the user.
 * @returns The state. Set it only while the input reacts.
 * @internal
 */
export function createOpenState(interactive: Signal<boolean>): WritableSignal<boolean> {
  return linkedSignal<boolean, boolean>({
    source: interactive,
    computation: (canOpen, previous) => canOpen && (previous?.value ?? false),
  });
}
