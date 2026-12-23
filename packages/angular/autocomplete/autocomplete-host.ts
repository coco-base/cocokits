import { DestroyRef, InjectionToken, inject, type Provider, type Signal } from '@angular/core';
import type { ThemeAttrs } from '@cocokits/shared';
import { CCK_FIELD_ZONE } from '@cocokits/angular/form-control';
import type { AutocompleteEvent, AutocompleteParts } from '@cocokits/machines/autocomplete';
import { chosenRegistration } from './autocomplete-sync';
import type { AutocompleteOptionRegistration } from './autocomplete-types';

/**
 * What a text box that hosts an Autocomplete input (the Chip list) keeps for itself: its id, its description and the
 * native state of its element. The Autocomplete input takes these over from the host, so the host stays the only
 * owner of the field facts. @internal
 */
export interface CckAutocompleteHostInput {
  readonly id?: string | undefined;
  readonly 'aria-required'?: 'true' | undefined;
  readonly 'aria-invalid'?: 'true' | undefined;
  readonly 'aria-describedby'?: string | undefined;
  readonly disabled?: true | undefined;
  readonly readonly?: true | undefined;
}

/**
 * What the input reports to its host about itself.
 * @internal
 */
export interface CckAutocompleteHostedInput {
  /** Whether the list is open and an option is highlighted: the Enter key then belongs to the Autocomplete. */
  readonly hasHighlight: () => boolean;
}

/**
 * The host of an Autocomplete input: a component whose own text box is the input. The host owns the value, the text,
 * the ids and the anchor; the input asks the host for them and reports the choices it makes. Without a host the input
 * owns them all. @internal
 */
export interface CckAutocompleteHost {
  /** The texts of the entries of the host: the value of the hosted Autocomplete, which always behaves as `multiple`. */
  readonly texts: Signal<readonly string[]>;
  /** The text of the text box. */
  readonly text: Signal<string>;
  /** The props the host keeps on its text box. */
  readonly input: Signal<CckAutocompleteHostInput>;
  /** The element the list lines up with. */
  readonly anchor: Signal<HTMLElement>;
  /** The user chose an option: the host toggles it by its text and empties the text. */
  readonly choose: (choice: string, event: Event | null) => void;
  /** The input tells the host how to read its highlight; `null` when the input goes away. */
  readonly attach: (input: CckAutocompleteHostedInput | null) => void;
}

/**
 * Gives an Autocomplete input to its host. A component that renders `input[cckAutocomplete]` in its own template
 * provides it (`viewProviders`).
 * @internal
 */
export const CCK_AUTOCOMPLETE_HOST = new InjectionToken<CckAutocompleteHost>('CCK_AUTOCOMPLETE_HOST');

/**
 * The host of the input, or `null` without one. Call it in an injection context.
 *
 * @returns The host.
 * @internal
 */
export function injectHost(): CckAutocompleteHost | null {
  return inject(CCK_AUTOCOMPLETE_HOST, { optional: true });
}

/**
 * Puts a hosted input in a zone of its field: it reads the state of the field, and does not claim the field, which
 * stays with the host. Outside a host the zone of the parent is kept. Provide it on the input directive.
 * @internal
 */
export const hostedZone: Provider = {
  provide: CCK_FIELD_ZONE,
  useFactory: () =>
    inject(CCK_AUTOCOMPLETE_HOST, { optional: true })
      ? true
      : inject(CCK_FIELD_ZONE, { optional: true, skipSelf: true }),
};

/**
 * The props of the hosted input: the host's own facts, and none of the Autocomplete's `data-*` but `data-state` and
 * `data-multiple`. Without a host the parts are returned as they are.
 *
 * @param parts - The props of every part.
 * @param host - The host, if there is one.
 * @returns The parts.
 * @internal
 */
export function hostedParts(
  parts: AutocompleteParts<unknown>,
  host: CckAutocompleteHost | null,
): AutocompleteParts<unknown> {
  if (!host) return parts;
  const own = host.input();
  return {
    ...parts,
    input: {
      ...parts.input,
      id: own.id,
      'aria-required': own['aria-required'],
      'aria-invalid': own['aria-invalid'],
      'aria-describedby': own['aria-describedby'],
      disabled: own.disabled,
      readOnly: own.readonly,
      'data-disabled': undefined,
      'data-readonly': undefined,
      'data-required': undefined,
      'data-invalid': undefined,
    },
  };
}

/**
 * The theme attributes of the input. A hosted input takes none: its look belongs to the host.
 *
 * @param attrs - The theme attributes of the Autocomplete input.
 * @param host - The host, if there is one.
 * @returns The attributes to bind.
 * @internal
 */
export function hostedTheme(attrs: ThemeAttrs, host: CckAutocompleteHost | null): ThemeAttrs {
  return host ? {} : attrs;
}

/**
 * Tells the host how to read the highlight, and withdraws it when the input is destroyed. Call it in an injection
 * context.
 *
 * @param host - The host, if there is one.
 * @param input - What the host may ask the input.
 * @internal
 */
export function attachHost(host: CckAutocompleteHost | null, input: CckAutocompleteHostedInput): void {
  if (!host) return;
  host.attach(input);
  inject(DestroyRef).onDestroy(() => {
    host.attach(null);
  });
}

/**
 * Reports a choice to the host: the text of the chosen option. An option whose value is not a text is not reported;
 * without a host nothing happens.
 *
 * @param host - The host, if there is one.
 * @param options - The registered options.
 * @param event - The event the machine got.
 * @param highlighted - The key of the highlighted option when the event came.
 * @internal
 */
export function hostedChoose(
  host: CckAutocompleteHost | null,
  options: readonly AutocompleteOptionRegistration[],
  event: AutocompleteEvent,
  highlighted: string | undefined,
): void {
  if (!host) return;
  const value = chosenRegistration(options, event, highlighted)?.value();
  if (typeof value === 'string') host.choose(value, 'event' in event ? event.event : null);
}
