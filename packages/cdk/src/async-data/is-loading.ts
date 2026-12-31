/**
 * Tells whether to show the loading state for some data. The answer is `true` while `loading` is `true`, and also
 * while a Promise is pending and `autoLoading` is `true`.
 *
 * @remarks
 * `autoLoading` changes only this answer. It never changes which data applies.
 *
 * @param facts - `loading` is what the app says. `waiting` is the state of the data, from `createAsyncData`.
 * `autoLoading` tells whether a pending Promise counts.
 * @returns Whether to show the loading state.
 * @example
 * const list = document.querySelector<HTMLElement>('#cities')!;
 * const cities = createAsyncData<readonly string[]>({
 *   onStateChange: ({ waiting }) => {
 *     list.toggleAttribute('data-loading', isLoading({ loading: false, autoLoading: true, waiting }));
 *   },
 * });
 * cities.set(Promise.resolve(['Berlin', 'Paris']));
 */
export function isLoading(facts: {
  readonly loading: boolean;
  readonly autoLoading: boolean;
  readonly waiting: boolean;
}): boolean {
  return facts.loading || (facts.autoLoading && facts.waiting);
}
