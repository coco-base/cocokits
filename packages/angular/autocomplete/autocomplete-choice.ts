import type { AutocompleteEvent } from '@cocokits/machines/autocomplete';
import type { CckAutocompleteHost } from './autocomplete-host';
import type { AutocompleteOptionRegistration } from './autocomplete-types';

/**
 * Tells a choice to the host and to the listeners of the panel.
 *
 * @param host - What hosts the input, or `null`.
 * @param panel - The panel of the input.
 * @param options - The registered options when the event came.
 * @param event - The choice: a pressed option, or the highlighted one for Enter.
 * @param highlighted - The key of the highlighted option when the event came.
 * @internal
 */
export function tellChoice(
  host: CckAutocompleteHost | null,
  panel: { readonly optionSelected: { emit(event: unknown): void } },
  options: readonly AutocompleteOptionRegistration[],
  event: AutocompleteEvent,
  highlighted: string | undefined,
): void {
  const key = event.type === 'OPTION.CLICK' ? event.key : highlighted;
  const chosen = options.find((candidate) => candidate.key === key);
  const value = chosen?.value();
  if (host && typeof value === 'string') host.choose(value, 'event' in event ? event.event : null);
  if (chosen?.option) panel.optionSelected.emit({ source: panel, option: chosen.option });
}

/**
 * Holds back the dismissals that come while a choice is told. A handler that hears it can move the focus out: that
 * belongs to the close of the choice, which is told last.
 *
 * @internal
 */
export function createChoiceHold(): {
  /** Whether the event is a dismissal that belongs to the choice. */
  readonly skips: (event: AutocompleteEvent) => boolean;
  /** Tells a change. `closes` is whether a close follows. */
  readonly run: (closes: boolean, tell: () => void) => void;
} {
  let closing = false;
  return {
    skips: (event) => closing && event.type === 'LIST.DISMISS',
    run: (closes, tell) => {
      closing = closes;
      try {
        tell();
      } finally {
        closing = false;
      }
    },
  };
}
