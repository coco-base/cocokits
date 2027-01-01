import { computed, inject, toRaw, type ComputedRef, type Ref } from 'vue';
import { SELECT_HOST_KEY } from '../internal/select-host';
import { useDefaultModel } from '../internal/use-default-model';
import type { SelectItemData, SelectRootProps, SelectValueOf } from './select.types';

/** What {@link useSelectModel} returns. */
export interface SelectModel<T, M extends boolean> {
  /** The value: bound with `v-model`, or kept by the Select when it is not bound. */
  readonly model: Ref<SelectValueOf<T, M> | undefined>;
  /** Restores the value at mount for a form reset: the bound or default value, else `null` or an empty list with `multiple`. */
  readonly restore: () => void;
  /** Whether several items can be selected. */
  readonly multiple: ComputedRef<boolean>;
  /** The value as a part gets it: never `undefined`, an unbound Select is `null` or an empty list. */
  readonly current: ComputedRef<SelectValueOf<T, M>>;
  /** The value of a single Select, `null` while it has none. */
  readonly single: () => T | null;
  /** The selected values as a list: one for a single Select, none while it has none. */
  readonly chosen: () => readonly T[];
  /** Writes a value the machine accepted; the model emits `update:modelValue`. */
  readonly write: (value: T | readonly T[] | null) => void;
  /** How two values are compared: `by` as a field name or a function, else `Object.is`. */
  readonly same: (a: T, b: T) => boolean;
  /** The `items` of the root as a list of entries. */
  readonly entries: ComputedRef<readonly SelectItemData<T>[]>;
}

/**
 * The value of a Select as a model, and what the root reads from its props about it. It lives in a `.ts` file so
 * that the generic `T` of the component keeps its type for the compiler and the linter alike.
 *
 * @param props - The props of the SelectRoot.
 * @returns The model, the reset and the helpers around the value.
 */
export function useSelectModel<T, M extends boolean>(props: SelectRootProps<T, M>): SelectModel<T, M> {
  const host = inject(SELECT_HOST_KEY, undefined);
  const model = useDefaultModel(props, 'modelValue', props.defaultValue, {
    owner: host?.value as Ref<SelectValueOf<T, M>> | undefined,
  });
  // The model reads `defaultValue` only while the prop is unbound, so a bound `null` stays `null`.
  const empty = computed(() => (props.multiple ? [] : null) as SelectValueOf<T, M>);
  const current = computed(() => model.value ?? empty.value);
  const mountValue = current.value;
  const same = (a: T, b: T): boolean => {
    const { by } = props;
    if (by === undefined) return Object.is(a, b);
    if (typeof by === 'function') return by(a, b);
    const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;
    return isObject(a) && isObject(b) ? Object.is(Reflect.get(a, by), Reflect.get(b, by)) : Object.is(a, b);
  };
  const entries = computed<readonly SelectItemData<T>[]>(() => {
    const given = props.items;
    if (!given) return [];
    if (Array.isArray(given)) return given as readonly SelectItemData<T>[];
    return Object.entries(given as Readonly<Record<string, string>>).map(([value, label]) => ({
      value: value as T,
      label,
    }));
  });
  return {
    model,
    restore: () => {
      // A parent that keeps the value in a `ref` gives a list back as another, reactive object.
      if (!host && toRaw(current.value) !== toRaw(mountValue)) model.value = mountValue;
    },
    multiple: computed(() => !!props.multiple),
    current,
    single: () => current.value as T | null,
    chosen: () => {
      const value: unknown = current.value;
      if (Array.isArray(value)) return value as readonly T[];
      return value === null ? [] : [value as T];
    },
    write: (value) => {
      model.value = value as SelectValueOf<T, M>;
    },
    same,
    entries,
  };
}
