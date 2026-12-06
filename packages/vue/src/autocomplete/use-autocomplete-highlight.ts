import { ref, watch, type Ref, type ShallowRef } from 'vue';
import {
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteState,
} from '@cocokits/machines/autocomplete';
import type { AutocompleteItemRegistration } from './autocomplete.context';

/** What {@link useAutocompleteHighlight} returns. */
export interface AutocompleteHighlight {
  /** The key of the highlighted option while the list is open. */
  readonly highlighted: Ref<string | undefined>;
  /** Scrolls the highlighted option into view after the next update. */
  readonly reveal: () => void;
  /** The event that opened the list: the highlight it asks for starts when the options have mounted. */
  readonly begin: (event: AutocompleteEvent) => void;
}

/** What the composable reads. */
export interface AutocompleteHighlightOptions<T> {
  /** Whether the Autocomplete is open. */
  readonly isOpen: Readonly<Ref<boolean>>;
  /** The registered options. */
  readonly registry: Readonly<ShallowRef<readonly AutocompleteItemRegistration<T>[]>>;
  /** The machine state, without the highlight. */
  readonly state: () => AutocompleteState<T>;
}

/**
 * The highlighted option. The options mount with the list, so an opening event waits for them: the machine decides
 * the highlight again, on the mounted options, as it would have for an open list. With auto highlight, a list whose
 * options change (a search on a server) highlights the first enabled option again, and a highlighted option that is
 * gone loses the highlight. The highlighted option scrolls into view at the nearest edge after a keyboard move or
 * an open.
 *
 * @param options - Whether it is open, the registry and the state.
 * @returns The highlight and how to reveal and start it.
 */
export function useAutocompleteHighlight<T>({
  isOpen,
  registry,
  state,
}: AutocompleteHighlightOptions<T>): AutocompleteHighlight {
  const highlighted = ref<string | undefined>(undefined);
  const revealTick = ref(0);
  let pending: AutocompleteEvent | null = null;

  watch(
    [isOpen, registry],
    ([open, options]) => {
      if (!open) {
        pending = null;
        highlighted.value = undefined;
        return;
      }
      if (options.length === 0) return;
      const current = state();
      const closed = { ...current, open: false, highlighted: undefined };
      const request = pending;
      pending = null;
      if (request) {
        const next = transitionAutocomplete(closed, request);
        highlighted.value = next?.highlight ?? undefined;
        if (next?.reveal) revealTick.value += 1;
        return;
      }
      if (highlighted.value !== undefined && options.some((option) => option.key === highlighted.value)) return;
      // The highlighted option is gone, or none is highlighted: auto highlight starts again, else the highlight clears.
      const again =
        current.autoHighlight === true
          ? transitionAutocomplete(closed, {
              type: 'INPUT.CHANGE',
              value: current.query ?? '',
              event: new Event('input'),
            })
          : null;
      highlighted.value = again?.highlight ?? undefined;
    },
    { flush: 'post' },
  );

  watch(
    revealTick,
    () => {
      const key = highlighted.value;
      registry.value.find((option) => option.key === key)?.element.scrollIntoView({ block: 'nearest' });
    },
    { flush: 'post' },
  );

  return {
    highlighted,
    reveal: () => {
      revealTick.value += 1;
    },
    begin: (event) => {
      pending = event;
    },
  };
}
