import { afterRenderEffect, computed, DestroyRef, inject, signal, untracked, type Signal } from '@angular/core';
import { createAsyncData, initialAsyncDataState, isLoading, type AsyncData } from '@cocokits/cdk/async-data';

/**
 * Options of {@link injectAsyncData}.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface InjectAsyncDataOptions<T> {
  /**
   * Returns the data, or a Promise of it. It runs again when a signal it reads changes. Return the value or the
   * Promise that you keep, and never start a request here.
   */
  readonly getInput?: (() => T | PromiseLike<T>) | undefined;
  /**
   * Returns whether the app says that data is on its way.
   * @defaultValue () => false
   */
  readonly getLoading?: (() => boolean) | undefined;
  /**
   * Returns whether a pending Promise counts as loading.
   * @defaultValue () => true
   */
  readonly getAutoLoading?: (() => boolean) | undefined;
}

/**
 * What {@link injectAsyncData} returns.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncDataBinding<T> {
  /** The last data that arrived. It stays while a Promise is pending and after one fails. `undefined` before the first data. */
  readonly data: Signal<T | undefined>;
  /** Whether to show the loading state. */
  readonly loading: Signal<boolean>;
  /** The reason that the latest Promise failed with. `undefined` when it did not fail. */
  readonly error: Signal<unknown>;
}

/**
 * Binds an input that takes a value or a Promise of it to the cdk async-data module. A new value shows in the render
 * that has it. The old data stays while a new Promise is pending. Call it in an injection context.
 *
 * @remarks
 * No Promise is followed on the server or in the first render in the browser. A Promise counts as pending there, also
 * when it has settled, so both renders give the same markup.
 *
 * @typeParam T - The type of the data, such as an array of items.
 * @param options - How to read the input and the two loading inputs.
 * @returns The signals for the data, the loading state and the error.
 */
export function injectAsyncData<T>(options: InjectAsyncDataOptions<T>): AsyncDataBinding<T> {
  const input = computed(() => options.getInput?.());
  /** Counts the changes of the tracker, which is no signal itself. */
  const changes = signal(0);
  let tracker: AsyncData<T | undefined> | undefined;

  const state = computed(() => {
    changes();
    return tracker ? tracker.stateFor(input()) : initialAsyncDataState<T | undefined>(input());
  });

  // It runs after the render that has the new input, and never on the server.
  afterRenderEffect({
    write: () => {
      const next = input();
      untracked(() => {
        tracker ??= createAsyncData<T | undefined>({
          onStateChange: () => {
            changes.update((count) => count + 1);
          },
        });
        tracker.set(next);
      });
    },
  });

  inject(DestroyRef).onDestroy(() => tracker?.destroy());

  return {
    data: computed(() => state().data),
    loading: computed(() =>
      isLoading({
        loading: options.getLoading?.() ?? false,
        autoLoading: options.getAutoLoading?.() ?? true,
        waiting: state().waiting,
      }),
    ),
    error: computed(() => state().error),
  };
}
