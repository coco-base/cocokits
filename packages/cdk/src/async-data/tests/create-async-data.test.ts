import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createAsyncData, initialAsyncDataState } from '../index';
import type { AsyncData, AsyncDataState } from '../index';

type Rows = readonly string[];

const A: Rows = ['a'];
const B: Rows = ['b'];
const C: Rows = ['c'];
const REASON = new Error('offline');

const has = (data: Rows | undefined): AsyncDataState<Rows> => ({ data, waiting: false, error: undefined });
const waitsWith = (data: Rows | undefined): AsyncDataState<Rows> => ({ data, waiting: true, error: undefined });
const failedWith = (data: Rows | undefined, error: unknown): AsyncDataState<Rows> => ({ data, waiting: false, error });

const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** A Promise that the test settles. */
function deferred() {
  let resolve: (value: Rows) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<Rows>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  const then = vi.spyOn(promise, 'then');
  return { promise, resolve, reject, then };
}

type Deferred = ReturnType<typeof deferred>;

interface Context {
  readonly tracker: AsyncData<Rows>;
  readonly p: Deferred;
  readonly p2: Deferred;
}

interface Row {
  readonly title: string;
  /** Brings the tracker to the start state. Its state changes are not counted. */
  readonly start?: (context: Context) => void;
  readonly act: (context: Context) => void;
  readonly state: AsyncDataState<Rows>;
  /** The state of each `onStateChange` call that `act` causes. */
  readonly calls: readonly AsyncDataState<Rows>[];
  /** How often `then` of `p` was called in the end. */
  readonly thenCalls?: number;
}

const unhandled = vi.fn();

beforeEach(() => {
  unhandled.mockClear();
  process.on('unhandledRejection', unhandled);
});

afterEach(() => {
  process.off('unhandledRejection', unhandled);
});

function setup() {
  const onStateChange = vi.fn<(state: AsyncDataState<Rows>) => void>();
  const tracker = createAsyncData<Rows>({ onStateChange });
  const context: Context = { tracker, p: deferred(), p2: deferred() };
  return { context, tracker, onStateChange };
}

const rows: readonly Row[] = [
  {
    title: 'row 1: a value applies at once',
    act: ({ tracker }) => {
      tracker.set(A);
    },
    state: has(A),
    calls: [has(A)],
  },
  {
    title: 'row 1: a value drops the pending Promise',
    start: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    act: ({ tracker, p }) => {
      tracker.set(A);
      p.resolve(B);
    },
    state: has(A),
    calls: [has(A)],
  },
  {
    title: 'row 1: the value from before a failed Promise clears the error',
    start: ({ tracker, p }) => {
      tracker.set(A);
      tracker.set(p.promise);
      p.reject(REASON);
    },
    act: ({ tracker }) => {
      tracker.set(A);
    },
    state: has(A),
    calls: [has(A)],
  },
  {
    title: 'row 1: undefined as the first input changes nothing',
    act: ({ tracker }) => {
      (tracker as AsyncData<Rows | undefined>).set(undefined);
    },
    state: has(undefined),
    calls: [],
  },
  {
    title: 'row 2: a Promise waits and keeps the data',
    start: ({ tracker }) => {
      tracker.set(A);
    },
    act: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    state: waitsWith(A),
    calls: [waitsWith(A)],
    thenCalls: 1,
  },
  {
    title: 'row 2: a Promise clears the error and keeps the data',
    start: ({ tracker, p }) => {
      tracker.set(A);
      tracker.set(p.promise);
      p.reject(REASON);
    },
    act: ({ tracker, p2 }) => {
      tracker.set(p2.promise);
    },
    state: waitsWith(A),
    calls: [waitsWith(A)],
  },
  {
    title: 'row 2: a second Promise while one is pending changes no state',
    start: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    act: ({ tracker, p2 }) => {
      tracker.set(p2.promise);
    },
    state: waitsWith(undefined),
    calls: [],
  },
  {
    title: 'row 3: the result replaces the data in one change',
    start: ({ tracker, p }) => {
      tracker.set(A);
      tracker.set(p.promise);
    },
    act: ({ p }) => {
      p.resolve(B);
    },
    state: has(B),
    calls: [has(B)],
  },
  {
    title: 'row 4: a rejection keeps the data and sets the error',
    start: ({ tracker, p }) => {
      tracker.set(A);
      tracker.set(p.promise);
    },
    act: ({ p }) => {
      p.reject(REASON);
    },
    state: failedWith(A, REASON),
    calls: [failedWith(A, REASON)],
  },
  {
    title: 'row 5: the result of a superseded Promise is ignored, also when it comes last',
    start: ({ tracker, p, p2 }) => {
      tracker.set(p.promise);
      tracker.set(p2.promise);
    },
    act: ({ p, p2 }) => {
      p2.resolve(C);
      void p2.promise.then(() => {
        p.resolve(B);
      });
    },
    state: has(C),
    calls: [has(C)],
  },
  {
    title: 'row 5: the rejection of a superseded Promise is ignored and handled',
    start: ({ tracker, p, p2 }) => {
      tracker.set(p.promise);
      tracker.set(p2.promise);
    },
    act: ({ p }) => {
      p.reject(REASON);
    },
    state: waitsWith(undefined),
    calls: [],
  },
  {
    title: 'row 6: the same value again changes nothing',
    start: ({ tracker }) => {
      tracker.set(A);
    },
    act: ({ tracker }) => {
      tracker.set(A);
    },
    state: has(A),
    calls: [],
  },
  {
    title: 'row 6: the same pending Promise is not followed again',
    start: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    act: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    state: waitsWith(undefined),
    calls: [],
    thenCalls: 1,
  },
  {
    title: 'row 6: the same settled Promise is not followed again',
    start: ({ tracker, p }) => {
      tracker.set(p.promise);
      p.reject(REASON);
    },
    act: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    state: failedWith(undefined, REASON),
    calls: [],
    thenCalls: 1,
  },
  {
    title: 'row 7: after destroy a settle and a new input do nothing',
    start: ({ tracker, p }) => {
      tracker.set(A);
      tracker.set(p.promise);
    },
    act: ({ tracker, p, p2 }) => {
      tracker.destroy();
      p.resolve(B);
      tracker.set(C);
      tracker.set(p2.promise);
      tracker.destroy();
    },
    state: waitsWith(A),
    calls: [],
  },
  {
    title: 'row 8: a Promise that never settles waits until the next input',
    start: ({ tracker, p }) => {
      tracker.set(p.promise);
    },
    act: () => undefined,
    state: waitsWith(undefined),
    calls: [],
  },
];

describe('createAsyncData', () => {
  it.each(rows)('$title', async ({ start, act, state, calls, thenCalls }) => {
    const { context, tracker, onStateChange } = setup();
    start?.(context);
    await flush();
    onStateChange.mockClear();
    act(context);
    await flush();
    expect(tracker.state()).toEqual(state);
    expect(onStateChange.mock.calls.map(([next]) => next)).toEqual(calls);
    if (thenCalls !== undefined) expect(context.p.then).toHaveBeenCalledTimes(thenCalls);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it('starts with no data, not waiting', () => {
    expect(setup().tracker.state()).toEqual(has(undefined));
  });

  it('follows an object that only has a then method', async () => {
    const { tracker, onStateChange } = setup();
    const then = vi.fn((onFulfilled?: ((value: Rows) => unknown) | null) => {
      onFulfilled?.(A);
    });
    tracker.set({ then } as unknown as PromiseLike<Rows>);
    expect(tracker.state()).toEqual(waitsWith(undefined));
    await flush();
    expect(tracker.state()).toEqual(has(A));
    expect(onStateChange.mock.calls).toEqual([[waitsWith(undefined)], [has(A)]]);
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('shows the result of a settled Promise one microtask later', async () => {
    const { tracker } = setup();
    tracker.set(Promise.resolve(A));
    expect(tracker.state()).toEqual(waitsWith(undefined));
    await Promise.resolve();
    expect(tracker.state()).toEqual(has(A));
  });

  it('accepts a new input from inside onStateChange', async () => {
    const tracker: AsyncData<Rows> = createAsyncData<Rows>({
      onStateChange: ({ data }) => {
        if (data === A) tracker.set(B);
      },
    });
    tracker.set(Promise.resolve(A));
    await flush();
    expect(tracker.state()).toEqual(has(B));
  });

  describe('row 9: stateFor', () => {
    it.each<{
      readonly title: string;
      readonly start: (context: Context) => void;
      readonly input: (context: Context) => Rows | PromiseLike<Rows>;
      readonly expected: AsyncDataState<Rows>;
    }>([
      {
        title: 'a value before any input',
        start: () => undefined,
        input: () => A,
        expected: has(A),
      },
      {
        title: 'a Promise before any input',
        start: () => undefined,
        input: ({ p }) => p.promise,
        expected: waitsWith(undefined),
      },
      {
        title: 'the last input, settled',
        start: ({ tracker, p }) => {
          tracker.set(p.promise);
          p.resolve(B);
        },
        input: ({ p }) => p.promise,
        expected: has(B),
      },
      {
        title: 'the last input, failed',
        start: ({ tracker, p }) => {
          tracker.set(A);
          tracker.set(p.promise);
          p.reject(REASON);
        },
        input: ({ p }) => p.promise,
        expected: failedWith(A, REASON),
      },
      {
        title: 'a value while a Promise is pending',
        start: ({ tracker, p }) => {
          tracker.set(A);
          tracker.set(p.promise);
        },
        input: () => B,
        expected: has(B),
      },
      {
        title: 'a new Promise after a failed one',
        start: ({ tracker, p }) => {
          tracker.set(A);
          tracker.set(p.promise);
          p.reject(REASON);
        },
        input: ({ p2 }) => p2.promise,
        expected: waitsWith(A),
      },
    ])('tells what set shows for $title, and changes nothing', async ({ start, input, expected }) => {
      const { context, tracker, onStateChange } = setup();
      start(context);
      await flush();
      onStateChange.mockClear();
      const before = tracker.state();
      const next = input(context);
      expect(tracker.stateFor(next)).toEqual(expected);
      expect(tracker.state()).toBe(before);
      expect(onStateChange).not.toHaveBeenCalled();
      tracker.set(next);
      expect(tracker.state()).toEqual(expected);
    });
  });
});

describe('initialAsyncDataState', () => {
  it.each([
    { title: 'a value', input: A, expected: has(A) },
    { title: 'a Promise', input: Promise.resolve(A), expected: waitsWith(undefined) },
    {
      title: 'an object with a then method',
      input: { then: () => undefined } as unknown as PromiseLike<Rows>,
      expected: waitsWith(undefined),
    },
    {
      title: 'a function with a then method',
      input: Object.assign(() => undefined, { then: () => undefined }) as unknown as PromiseLike<Rows>,
      expected: waitsWith(undefined),
    },
    { title: 'undefined', input: undefined, expected: has(undefined) },
  ])('gives the state of $title', ({ input, expected }) => {
    expect(initialAsyncDataState<Rows | undefined>(input)).toEqual(expected);
  });

  it.each([{ input: null }, { input: { then: 'later' } }, { input: 0 }])('takes $input as a value', ({ input }) => {
    expect(initialAsyncDataState<unknown>(input)).toEqual({ data: input, waiting: false, error: undefined });
  });

  it('gives the type of the data, not of the Promise', () => {
    expectTypeOf(initialAsyncDataState<Rows>(Promise.resolve(A))).toEqualTypeOf<AsyncDataState<Rows>>();
  });
});
