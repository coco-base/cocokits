import { computed, onScopeDispose, shallowRef, triggerRef, watchEffect, type ComputedRef, type Ref } from 'vue';
import { createAsyncData, initialAsyncDataState, isLoading, type AsyncData } from '@cocokits/cdk/async-data';

/**
 * Options of {@link useAsyncData}.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface UseAsyncDataOptions<T> {
  /**
   * Returns the data, or a Promise of it. It is compared by identity: return the value or the Promise that you keep, and
   * never start a request here. When not set, there is no data.
   */
  readonly getInput?: (() => T | PromiseLike<T> | undefined) | undefined;
  /**
   * Returns whether the app says that data is on its way.
   * @defaultValue () => false
   */
  readonly getLoading?: (() => boolean | undefined) | undefined;
  /**
   * Returns whether a pending Promise counts as loading too. It never changes which data applies.
   * @defaultValue () => true
   */
  readonly getAutoLoading?: (() => boolean | undefined) | undefined;
}

/**
 * What {@link useAsyncData} returns.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncDataBinding<T> {
  /**
   * The last data that arrived, as it was given: it is not made reactive. It stays while a Promise is pending and after
   * one fails. `undefined` before the first data.
   */
  readonly data: Readonly<Ref<T | undefined>>;
  /** Whether to show the loading state. */
  readonly loading: ComputedRef<boolean>;
  /** The reason that the latest Promise failed with. It is `undefined` when it did not fail, and a new input clears it. */
  readonly error: Readonly<Ref<unknown>>;
}

/**
 * Follows a data input that takes a value or a Promise of it, with `createAsyncData` of `@cocokits/cdk/async-data`.
 * The old data stays until the new data is there, and only the latest input counts.
 *
 * A new input shows in the render that has it. On the server and in the first client render no Promise is followed, so
 * a Promise counts as pending in both, also when it has settled, and the markup is equal.
 *
 * @typeParam T - The type of the data, such as an array of items.
 * @param options - How to read the input and the loading flags.
 * @returns The data, whether to show the loading state, and the error.
 */
export function useAsyncData<T>(options: UseAsyncDataOptions<T>): AsyncDataBinding<T> {
  // Shared by the render and the tracker, so a getter that makes a new array gives both the same one.
  const input = computed(() => options.getInput?.());
  /** `null` until mount. It is triggered by hand, because the tracker itself is not reactive. */
  const followed = shallowRef<AsyncData<T | undefined> | null>(null);
  const state = computed(() => followed.value?.stateFor(input.value) ?? initialAsyncDataState(input.value));

  let tracker: AsyncData<T | undefined> | undefined;
  // `post` runs after mount and never on the server. Later it runs in the flush that updated the DOM, so no Promise of
  // an earlier input can settle before the tracker has the new one.
  watchEffect(
    () => {
      tracker ??= followed.value = createAsyncData<T | undefined>({
        onStateChange: () => {
          triggerRef(followed);
        },
      });
      tracker.set(input.value);
    },
    { flush: 'post' },
  );
  onScopeDispose(() => tracker?.destroy());

  return {
    data: computed(() => state.value.data),
    loading: computed(() =>
      isLoading({
        loading: options.getLoading?.() ?? false,
        autoLoading: options.getAutoLoading?.() ?? true,
        waiting: state.value.waiting,
      }),
    ),
    error: computed(() => state.value.error),
  };
}
