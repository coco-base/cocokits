import type { AutocompleteState } from '@cocokits/machines/autocomplete';
import type { AutocompleteHost } from '../internal/autocomplete-host';

/**
 * What a host takes over from the Root: the value, the text on close, the equality, `name` and `required`. It lives in
 * a `.ts` file so that the generic `T` of the component keeps its type for the compiler and the linter alike.
 *
 * @internal
 * @param host - The host, if there is one.
 * @returns The state fields the host sets; none without a host.
 */
export function hostedState<T>(host: AutocompleteHost | null): Partial<AutocompleteState<T>> {
  if (!host) return {};
  return {
    value: host.texts as unknown as readonly T[],
    multiple: true,
    keepTextOnClose: true,
    isItemEqual: Object.is,
    name: undefined,
    required: undefined,
  };
}

/**
 * The query the list filters by. A hosted text is the list's: after a typed delimiter or a choice it is the filter.
 *
 * @internal
 * @param open - Whether the list is open.
 * @param query - The text typed since the list opened.
 * @param host - The host, if there is one.
 * @returns The query.
 */
export function hostedQuery(open: boolean, query: string, host: AutocompleteHost | null): string {
  if (!open) return '';
  return host && query !== '' ? host.text : query;
}
