import { computed, type Signal } from '@angular/core';
import { closeOnLock } from '@cocokits/angular-core';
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
  readonly element: HTMLInputElement;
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

/** What {@link createAutocompleteStateSignals} gives the input directive. @internal */
export interface AutocompleteStateSignals {
  readonly state: Signal<AutocompleteState<unknown>>;
  /** The props of every part. */
  readonly parts: Signal<AutocompleteParts<unknown>>;
  /** Whether the input reacts to the user: not disabled and not read-only, by itself or by its field. */
  readonly interactive: Signal<boolean>;
  /** Whether a method must not open the list now. */
  readonly refusesOpen: () => boolean;
  /** Closes the list and takes nothing over: the typed text and the value stay. */
  readonly closeByLock: () => void;
}

/**
 * The machine state of an Autocomplete worked out from its signals, and the props of every part. An input that no longer
 * reacts closes its list. Call it in an injection context.
 *
 * @param o - The signals of the input directive and its panel.
 * @returns The state, the props and the lock.
 * @internal
 */
export function createAutocompleteStateSignals(o: AutocompleteStateInputs): AutocompleteStateSignals {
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

  // The template of a host hands its locks to the input late in the render, so the input asks the host itself.
  const facts = computed(() => {
    const own = o.host?.input();
    return own ? { ...o.facts(), disabled: own.disabled, readOnly: own.readonly } : o.facts();
  });

  const state = computed<AutocompleteState<unknown>>(() => {
    const panel = o.panel();
    const config = panel._config();
    const placement = o.placement();
    const host = o.host ?? null;
    return createAutocompleteState<unknown>({
      ...facts(),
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
  const interactive = computed(() => {
    const field = o.fieldContext()?.state;
    const { disabled, readOnly } = facts();
    return ![disabled, readOnly, field?.disabled, field?.readOnly].some(Boolean);
  });
  const closeByLock = (): void => {
    o.send({ type: 'LIST.DISMISS', reason: 'disabled', event: null });
  };
  const { refusesOpen } = closeOnLock({
    open: o.isOpen,
    locked: computed(() => !interactive()),
    trigger: () => o.element,
    close: closeByLock,
  });
  return { state, parts, interactive, refusesOpen, closeByLock };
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
