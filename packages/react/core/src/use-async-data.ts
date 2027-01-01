'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { createAsyncData, initialAsyncDataState, isLoading, type AsyncData } from '@cocokits/cdk/async-data';

/**
 * Options of {@link useAsyncData}.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface UseAsyncDataOptions<T> {
  /**
   * The data, or a Promise of it. It is compared by identity: create a Promise once and keep it, never in render.
   * When not set, there is no data.
   */
  readonly input?: T | PromiseLike<T> | undefined;
  /**
   * Whether the app says that data is on its way.
   * @defaultValue false
   */
  readonly loading?: boolean | undefined;
  /**
   * Whether a pending Promise counts as loading too. It never changes which data applies.
   * @defaultValue true
   */
  readonly autoLoading?: boolean | undefined;
}

/**
 * What {@link useAsyncData} returns.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncDataBinding<T> {
  /** The last data that arrived. It stays while a Promise is pending and after one fails. `undefined` before the first data. */
  readonly data: T | undefined;
  /** Whether to show the loading state. */
  readonly loading: boolean;
  /** The reason that the latest Promise failed with. It is `undefined` when it did not fail, and a new input clears it. */
  readonly error: unknown;
}

/**
 * Follows a data input that takes a value or a Promise of it, with `createAsyncData` of `@cocokits/cdk/async-data`.
 * The old data stays until the new data is there, and only the latest input counts.
 *
 * A new input shows in the render that has it. On the server and in the first client render no Promise is followed, so
 * a Promise counts as pending in both, also when it has settled, and the markup is equal.
 *
 * @typeParam T - The type of the data, such as an array of items.
 * @param options - The input and the loading flags.
 * @returns The data, whether to show the loading state, and the error.
 */
export function useAsyncData<T>({
  input,
  loading = false,
  autoLoading = true,
}: UseAsyncDataOptions<T>): AsyncDataBinding<T> {
  // A new object for each change of the tracker, so React renders again. `null` until mount.
  const [followed, setFollowed] = useState<{ readonly tracker: AsyncData<T | undefined> } | null>(null);
  const current = useRef<AsyncData<T | undefined> | null>(null);
  const giving = useRef(false);

  // Layout effects: after the commit no Promise of an earlier input can settle before the tracker has the new one.
  useLayoutEffect(() => {
    const tracker = createAsyncData<T | undefined>({
      onStateChange: () => {
        // The render that was just committed already shows what its own input leads to.
        if (!giving.current) setFollowed({ tracker });
      },
    });
    // React also runs effects again for a subtree that was hidden. The data from before stays then.
    tracker.set(current.current?.state().data);
    current.current = tracker;
    setFollowed({ tracker });
    return () => {
      tracker.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    giving.current = true;
    current.current?.set(input);
    giving.current = false;
  }, [input]);

  const { data, waiting, error } = followed
    ? followed.tracker.stateFor(input)
    : initialAsyncDataState<T | undefined>(input);
  return { data, loading: isLoading({ loading, autoLoading, waiting }), error };
}
