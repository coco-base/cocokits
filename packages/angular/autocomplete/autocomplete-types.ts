import { InjectionToken, type Provider, type Signal, type WritableSignal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { CckAutocomplete } from './autocomplete';
import type {
  AutocompleteEvent,
  AutocompleteLabels,
  AutocompleteOptionConfig,
  AutocompleteParts,
} from '@cocokits/machines/autocomplete';

/**
 * The type of the value of one option. For a single Autocomplete it is `V`. With `multiple`, it is the type of one
 * item of the list.
 *
 * @typeParam V - The type of the value of the Autocomplete.
 */
export type CckAutocompleteItem<V> = V extends readonly (infer Item)[] ? Item : V;

/**
 * The panel a trigger input opens: a panel of one item of the value, or, when the value is text, a panel of text (a
 * value of a fixed set of texts, such as `'Apple' | 'Banana'`, opens a panel of `string`).
 *
 * @typeParam V - The type of the value of the trigger input.
 */
export type CckAutocompletePanel<V> =
  CckAutocomplete<CckAutocompleteItem<NoInfer<V>>> | (V extends string ? CckAutocomplete : never);

/**
 * What `optionSelected` reports of an option: the signals of the option. A `CckAutocompleteOption` has the same members.
 *
 * @typeParam T - The type of the value of one option. When not set, it is `string`.
 */
export interface CckAutocompleteOptionRef<T = string> {
  /** The option's value. */
  readonly value: Signal<T | null | undefined>;
  /** The option's `id`, if it has one. */
  readonly id: Signal<string | undefined>;
  /** Whether the option itself is disabled. */
  readonly disabled: Signal<boolean>;
}

/**
 * What an option tells the Autocomplete about itself. @internal
 */
export interface AutocompleteOptionRegistration {
  /** The registration key, never derived from the value. */
  readonly key: string;
  /** The option element. */
  readonly element: HTMLElement;
  /** The option itself, as `optionSelected` reports it. */
  readonly option: unknown;
  /** The option's value. */
  readonly value: Signal<unknown>;
  /** The option's own `id`, if it has one. */
  readonly id: Signal<string | undefined>;
  /** Whether the option, or its group, is disabled. */
  readonly disabled: Signal<boolean>;
  /** Whether a description part is mounted in the option. */
  readonly hasDescription: Signal<boolean>;
  /** The trimmed text of the option's content, read from the document. */
  readonly label: () => string;
}

/**
 * What the input directive reads from its panel. Every member is a read-only signal, so a panel of any value type fits. @internal
 */
export interface AutocompletePanelView {
  readonly multiple: Signal<boolean>;
  readonly filter: Signal<boolean>;
  readonly compareWith: Signal<(a: never, b: never) => boolean>;
  readonly displayWith: Signal<((value: never) => string) | undefined>;
  readonly side: Signal<OverlaySide>;
  readonly align: Signal<OverlayAlign>;
  readonly ariaLabel: Signal<string | undefined>;
  readonly ariaLabelledBy: Signal<string | undefined>;
  readonly _config: Signal<AutocompleteConfigState>;
  readonly _options: Signal<readonly AutocompleteOptionRegistration[]>;
  readonly _empties: Signal<number>;
  readonly _labelVersion: Signal<number>;
}

/**
 * What the panel needs from the input directive that owns the state. A type, not the class: the directive imports
 * the panel, so importing it back would be a cycle. @internal
 */
export interface AutocompleteLink {
  /** The props of every part. */
  readonly parts: Signal<AutocompleteParts<unknown>>;
  /** The values the hidden inputs carry, one input each; none while no `name` is set. */
  readonly formInputs: Signal<readonly string[]>;
  /** The `form` attribute of the hidden inputs. */
  readonly form: Signal<string | undefined>;
  /** The `autocomplete` attribute of the hidden inputs. */
  readonly autocomplete: Signal<string | undefined>;
  /** Whether a submit was blocked because the Autocomplete is required and empty. */
  readonly blockedSubmit: Signal<boolean>;
  /** The text of the validation message of a blocked submit. */
  readonly validationMessage: Signal<string>;
  /** The side and align the positioning module settled on. */
  readonly placement: WritableSignal<{ side: OverlaySide; align: OverlayAlign } | null>;
  readonly onInvalid: (event: Event) => void;
  readonly onAutofill: (event: Event, current: string) => void;
}

/**
 * The configuration of every Autocomplete below the provider. Give it with `provideCckAutocompleteConfig()`,
 * `CCK_AUTOCOMPLETE_CONFIG` or the `autocomplete` key of `provideCckConfig()`. An input on the panel wins over it,
 * then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckAutocompleteConfig {
  /**
   * Whether a close without a choice puts the text of the value back, and an emptied text empties the value. When
   * not set, it is `true`.
   * @defaultValue true
   */
  requireSelection?: boolean | undefined;
  /**
   * Whether the first enabled option is highlighted after the list opens and after each change of the text. When
   * not set, it is `false`.
   * @defaultValue false
   */
  autoActiveFirstOption?: boolean | undefined;
  /**
   * The texts of the Autocomplete. A text you leave out keeps its default: `clear` is `'Clear'`.
   */
  labels?: Partial<AutocompleteLabels> | undefined;
  /**
   * A function that tells, for each option, whether it is disabled. It gets the value and the text of the option. When not set, no option is disabled.
   * @remarks The result is added to the `disabled` input of the option.
   */
  optionConfig?: AutocompleteOptionConfig<never> | undefined;
}

/** The config of a panel after the levels merged: every key with a built-in default is set. @internal */
export interface AutocompleteConfigState extends CckAutocompleteConfig {
  requireSelection: boolean;
  autoActiveFirstOption: boolean;
  labels: AutocompleteLabels;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Autocomplete, app-wide. */
    autocomplete?: CckAutocompleteConfig | undefined;
  }
}

/**
 * The configuration of every Autocomplete below the provider. A raw `useValue` is the whole config of this level;
 * use `provideCckAutocompleteConfig()` to merge with the config above.
 * @example
 * @Component({
 *   providers: [{ provide: CCK_AUTOCOMPLETE_CONFIG, useValue: { requireSelection: false } }],
 * })
 * export class AddressForm {}
 */
export const CCK_AUTOCOMPLETE_CONFIG = new InjectionToken<CckAutocompleteConfig | Signal<CckAutocompleteConfig>>(
  'CCK_AUTOCOMPLETE_CONFIG',
);

/**
 * Gives the configuration to every Autocomplete below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckAutocompleteConfig({ autoActiveFirstOption: true, labels: { clear: 'Remove' } })]
 */
export function provideCckAutocompleteConfig(config: CckAutocompleteConfig | Signal<CckAutocompleteConfig>): Provider {
  return provideComponentConfig(CCK_AUTOCOMPLETE_CONFIG, config);
}

/** The event type the controller sends; the same as the machine's. @internal */
export type AutocompleteSend = (event: AutocompleteEvent) => boolean;
