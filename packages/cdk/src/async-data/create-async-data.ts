/**
 * What is known about some data at one moment.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncDataState<T> {
  /** The last data that arrived. It stays while a Promise is pending and after one fails. `undefined` before the first data. */
  readonly data: T | undefined;
  /** Whether the latest input is a Promise that is still pending. */
  readonly waiting: boolean;
  /** The reason that the latest Promise failed with. It is `undefined` when it did not fail, and a new input clears it. */
  readonly error: unknown;
}

/**
 * Options of {@link createAsyncData}.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncDataOptions<T> {
  /** Called once after every change of the state, with the new state. */
  readonly onStateChange: (state: AsyncDataState<T>) => void;
}

/**
 * Keeps the newest data of an input that takes a value or a Promise of it.
 *
 * @typeParam T - The type of the data, such as an array of items.
 */
export interface AsyncData<T> {
  /**
   * Gives a new input. A value applies at once. A Promise applies when it fulfills, and the old data stays until then.
   *
   * @remarks
   * The Promise of an earlier input is ignored from now on.
   *
   * Inputs are compared by identity. The same value or the same Promise again does nothing, so create a Promise
   * once and keep it.
   *
   * @param input - The data, or a Promise of it.
   * @example
   * cities.set(['Berlin', 'Paris']);
   */
  set(input: T | PromiseLike<T>): void;
  /** Returns the current state. */
  readonly state: () => AsyncDataState<T>;
  /**
   * Tells what the state is after `set(input)`, without giving the input. It changes nothing.
   * Use it to draw a new input before you give it.
   *
   * @param input - The data, or a Promise of it.
   * @returns The state that `set(input)` leads to.
   * @example
   * const { data, waiting } = cities.stateFor(['Berlin', 'Paris']);
   */
  stateFor(input: T | PromiseLike<T>): AsyncDataState<T>;
  /** Stops following the pending Promise. After this, calls do nothing. */
  destroy(): void;
}

/** A Promise, or any other object or function with a `then` method. */
function isThenable<T>(input: T | PromiseLike<T>): input is PromiseLike<T> {
  return (
    ((typeof input === 'object' && input !== null) || typeof input === 'function') &&
    typeof (input as Partial<PromiseLike<T>>).then === 'function'
  );
}

/** The state right after a new input, when `data` is what was there before. */
function stateAfter<T>(input: T | PromiseLike<T>, data: T | undefined): AsyncDataState<T> {
  return isThenable(input)
    ? { data, waiting: true, error: undefined }
    : { data: input, waiting: false, error: undefined };
}

/**
 * Gives the state of an input that nothing follows yet. A value is the data. A Promise is pending with no data, also
 * when it has already settled.
 *
 * @remarks
 * It is the same on a server and in the browser. Use it for the first render, so both give the same markup.
 *
 * @typeParam T - The type of the data, such as an array of items.
 * @param input - The data, or a Promise of it.
 * @returns The state for the first render.
 * @example
 * const { data, waiting } = initialAsyncDataState(['Berlin', 'Paris']);
 * console.log(data?.length, waiting);
 */
export function initialAsyncDataState<T>(input: T | PromiseLike<T>): AsyncDataState<T> {
  return stateAfter(input, undefined);
}

/**
 * Follows data that is there now or arrives later. Give it a value or a Promise, and it keeps the newest data. The old
 * data stays until the new data is there, so a list never becomes empty in between.
 *
 * @remarks
 * Only the latest input counts. When you give a new input while a Promise is pending, the result of that Promise is
 * ignored. It is not canceled, because a Promise cannot be canceled. Stop the request in your own code when you
 * need to.
 *
 * It never fetches data itself. When a Promise fails, the reason is in `error` and the old data stays. The failure
 * counts as handled, so the browser does not report it. To try again, give a new Promise.
 *
 * @typeParam T - The type of the data, such as an array of items.
 * @param options - The state callback.
 * @returns The tracker. Call `destroy()` when you are done.
 * @example
 * const list = document.querySelector<HTMLElement>('#cities')!;
 * const cities = createAsyncData<readonly string[]>({
 *   onStateChange: ({ data, waiting }) => {
 *     list.toggleAttribute('data-loading', waiting);
 *     list.replaceChildren(
 *       ...(data ?? []).map((city) => {
 *         const item = document.createElement('li');
 *         item.textContent = city;
 *         return item;
 *       }),
 *     );
 *   },
 * });
 * cities.set(fetch('/cities.json').then((response) => response.json()));
 * // Later, when you are done:
 * cities.destroy();
 */
export function createAsyncData<T>(options: AsyncDataOptions<T>): AsyncData<T> {
  let state: AsyncDataState<T> = { data: undefined, waiting: false, error: undefined };
  /** The latest input. It is `null` before the first one, because `undefined` is an input too. */
  let last: { readonly input: T | PromiseLike<T> } | null = null;
  let destroyed = false;

  const change = (next: AsyncDataState<T>): void => {
    if (Object.is(next.data, state.data) && next.waiting === state.waiting && Object.is(next.error, state.error))
      return;
    state = next;
    options.onStateChange(next);
  };

  const isLast = (input: T | PromiseLike<T>): boolean => last !== null && Object.is(last.input, input);

  return {
    set(input) {
      if (destroyed || isLast(input)) return;
      const current = { input };
      last = current;
      if (isThenable(input)) {
        const settle = (next: () => AsyncDataState<T>): void => {
          if (!destroyed && last === current) change(next());
        };
        // `Promise.resolve` also takes an object that only has a `then` method, and one that throws or settles twice.
        void Promise.resolve(input).then(
          (data) => {
            settle(() => ({ data, waiting: false, error: undefined }));
          },
          (error: unknown) => {
            settle(() => ({ data: state.data, waiting: false, error }));
          },
        );
      }
      change(stateAfter(input, state.data));
    },
    state: () => state,
    stateFor: (input) => (isLast(input) ? state : stateAfter(input, state.data)),
    destroy() {
      destroyed = true;
    },
  };
}
