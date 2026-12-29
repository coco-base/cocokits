import { computed, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { createTypeahead, type Typeahead } from '@cocokits/cdk/roving-focus';
import type { SelectItem } from '@cocokits/machines/select';
import type { SelectClosedRegistration } from './select.context';
import { useSelectConfig, type SelectConfig } from './select.config';
import type { SelectItemData } from './select.types';

/**
 * The config of one Select and its type-to-find buffer. A change of the pause makes a new buffer; the old one is
 * emptied and dropped. It lives in a `.ts` file so the `SelectRoot` stays under the line limit.
 *
 * @internal
 * @param props - The two props of the SelectRoot that are config keys.
 * @returns The resolved config and the buffer.
 */
export function useSelectTypeahead(props: SelectConfig): {
  readonly config: ComputedRef<SelectConfig>;
  readonly typeahead: ComputedRef<Typeahead>;
} {
  const config = useSelectConfig(() => ({
    typeaheadDebounceInterval: props.typeaheadDebounceInterval,
    canSelectNullableOptions: props.canSelectNullableOptions,
  }));
  const typeahead = computed(() => createTypeahead({ timeoutMs: config.value.typeaheadDebounceInterval }));
  watch(typeahead, (_next, previous) => {
    previous.reset();
  });
  return { config, typeahead };
}

/**
 * The options with a `null` or `undefined` value that a closed Select knows, as machine items. A Select with
 * `canSelectNullableOptions` shows such an option as selected while its value is empty, and its items mount only
 * with the list. The list keeps its identity while the keys stay the same: a text part that renders again registers
 * its option again, and a new list on each of those would render the Select again, in a loop.
 *
 * @internal
 * @param enabled - Whether the Select can select a nullish option.
 * @param closed - The options of the closed list.
 * @param entries - The `items` of the root as a list.
 * @returns The machine items; none while disabled or while no option has a nullish value.
 */
export function useClosedNullableItems<T>(
  enabled: () => boolean,
  closed: Readonly<ShallowRef<readonly SelectClosedRegistration<T>[]>>,
  entries: Readonly<Ref<readonly SelectItemData<T>[]>>,
): ComputedRef<readonly SelectItem<T>[]> {
  let last: readonly SelectItem<T>[] = [];
  return computed(() => {
    const next = enabled() ? closedNullableItems(closed.value, entries.value) : [];
    if (next.length !== last.length || next.some((item, index) => item.key !== last[index]?.key)) last = next;
    return last;
  });
}

const isNullish = (value: unknown): boolean => value === undefined || value === null;

/**
 * The options with a `null` or `undefined` value that a closed Select knows: its items mount with the list, so while
 * it is closed only the closed registrations and the `items` of the root are left.
 *
 * @param closed - The options of the closed list.
 * @param entries - The `items` of the root as a list.
 * @returns The machine items; none when no option has a nullish value.
 */
function closedNullableItems<T>(
  closed: readonly SelectClosedRegistration<T>[],
  entries: readonly SelectItemData<T>[],
): readonly SelectItem<T>[] {
  // Nothing is read here: the value and the text are getters, read when the machine uses them, so no render tracks them.
  const known = closed.filter((option) => isNullish(option.value));
  if (known.length > 0) {
    return known.map((option) => ({
      key: option.key,
      get value() {
        return option.value;
      },
      get text() {
        return option.text;
      },
    }));
  }
  return entries.flatMap((entry, index) =>
    isNullish(entry.value) ? [{ key: `items-${String(index)}`, value: entry.value, label: entry.label }] : [],
  );
}

/** A printable key without Ctrl, Meta or Alt; a space opens the list instead. */
export const isPrintable = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && event.key !== ' ' && !event.altKey && !event.ctrlKey && !event.metaKey;
