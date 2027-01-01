// @vitest-environment jsdom
import { defineComponent, h, isReactive, KeepAlive, ref, shallowReactive, type PropType } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncData, type AsyncDataBinding } from '../src/index';
import { cleanUp, defer, mountApp, nextTask, renderOnServer, watchConsole } from './loading-helpers';

interface HostProps {
  input?: string | PromiseLike<string> | undefined;
  loading?: boolean | undefined;
  autoLoading?: boolean | undefined;
}

/** What each render of the host showed, in order. */
let log: string[] = [];
/** Runs in every render of the host. */
let duringRender: () => void = () => undefined;

const Host = defineComponent({
  props: {
    input: { type: null as unknown as PropType<string | PromiseLike<string> | undefined>, default: undefined },
    loading: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    autoLoading: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  setup(props) {
    const { data, loading, error } = useAsyncData<string>({
      getInput: () => props.input,
      getLoading: () => props.loading,
      getAutoLoading: () => props.autoLoading,
    });
    return () => {
      const shown = `${data.value ?? 'nothing'}, ${loading.value ? 'loading' : 'idle'}, ${(error.value as string | undefined) ?? 'no error'}`;
      log.push(shown);
      duringRender();
      return h('p', shown);
    };
  },
});

/** Mounts the host. Write to the returned props to render it again. */
function mountHost(initial: HostProps): { readonly props: HostProps; readonly unmount: () => void } {
  const props: HostProps = shallowReactive(initial);
  const { app } = mountApp({ render: () => h(Host, { ...props }) });
  return {
    props,
    unmount: () => {
      app.unmount();
    },
  };
}

/** Runs the action and returns what every render after it showed. */
async function shownAfter(action: () => unknown): Promise<string[]> {
  log = [];
  action();
  await nextTask();
  return log;
}

beforeEach(() => {
  log = [];
  duringRender = () => undefined;
  watchConsole();
});
afterEach(cleanUp);

describe('useAsyncData', () => {
  it.each<{
    readonly title: string;
    readonly props: () => HostProps;
    readonly first: string;
    readonly mounted: string;
  }>([
    {
      title: 'a value',
      props: () => ({ input: 'v' }),
      first: 'v, idle, no error',
      mounted: 'v, idle, no error',
    },
    {
      title: 'a pending Promise',
      props: () => ({ input: defer().promise }),
      first: 'nothing, loading, no error',
      mounted: 'nothing, loading, no error',
    },
    {
      title: 'a pending Promise without autoLoading',
      props: () => ({ input: defer().promise, autoLoading: false }),
      first: 'nothing, idle, no error',
      mounted: 'nothing, idle, no error',
    },
    {
      title: 'a settled Promise',
      props: () => ({ input: Promise.resolve('w') }),
      first: 'nothing, loading, no error',
      mounted: 'w, idle, no error',
    },
    {
      title: 'no input',
      props: () => ({}),
      first: 'nothing, idle, no error',
      mounted: 'nothing, idle, no error',
    },
    {
      title: 'loading with a value',
      props: () => ({ input: 'v', loading: true }),
      first: 'v, loading, no error',
      mounted: 'v, loading, no error',
    },
    {
      title: 'loading without autoLoading and with a pending Promise',
      props: () => ({ input: defer().promise, loading: true, autoLoading: false }),
      first: 'nothing, loading, no error',
      mounted: 'nothing, loading, no error',
    },
  ])(
    'renders $title the same on the server and in the first client render, and follows it after mount',
    async ({ props, first, mounted }) => {
      const given = props();
      const { container, hydrate } = await renderOnServer({ render: () => h(Host, given) });
      expect(container.textContent).toBe(first);

      const shown = await shownAfter(hydrate);
      expect(shown).toEqual(first === mounted ? [first] : [first, mounted]);
      expect(container.textContent).toBe(mounted);
    },
  );

  it('shows a new value in the render that has it, and never the old one again', async () => {
    const { props } = mountHost({ input: 'v1' });
    expect(await shownAfter(() => (props.input = 'v2'))).toEqual(['v2, idle, no error']);
  });

  it('keeps the value while a Promise is pending, and replaces it in one render', async () => {
    const next = defer();
    const { props } = mountHost({ input: 'v' });
    expect(await shownAfter(() => (props.input = next.promise))).toEqual(['v, loading, no error']);
    expect(
      await shownAfter(() => {
        next.resolve('w');
      }),
    ).toEqual(['w, idle, no error']);
  });

  it('ignores a pending Promise once a value replaced it', async () => {
    const old = defer();
    const { props } = mountHost({ input: old.promise });
    expect(await shownAfter(() => (props.input = 'v'))).toEqual(['v, idle, no error']);
    expect(
      await shownAfter(() => {
        old.resolve('late');
      }),
    ).toEqual([]);
  });

  it('goes from a value through a Promise to a value, and ignores the Promise', async () => {
    const skipped = defer();
    const { props } = mountHost({ input: 'v' });
    expect(await shownAfter(() => (props.input = skipped.promise))).toEqual(['v, loading, no error']);
    expect(await shownAfter(() => (props.input = 'v2'))).toEqual(['v2, idle, no error']);
    expect(
      await shownAfter(() => {
        skipped.resolve('late');
      }),
    ).toEqual([]);
  });

  it('follows only the newest of two Promises', async () => {
    const first = defer();
    const second = defer();
    const { props } = mountHost({ input: 'v' });
    await shownAfter(() => (props.input = first.promise));
    await shownAfter(() => (props.input = second.promise));
    expect(log.every((shown) => shown === 'v, loading, no error')).toBe(true);
    expect(
      await shownAfter(() => {
        first.resolve('late');
      }),
    ).toEqual([]);
    expect(
      await shownAfter(() => {
        second.resolve('w');
      }),
    ).toEqual(['w, idle, no error']);
  });

  it('ignores a Promise that settles in the render that replaces it', async () => {
    const first = defer();
    const second = defer();
    const { props } = mountHost({ input: first.promise });
    await nextTask();
    duringRender = () => {
      first.resolve('late');
    };
    // The loading flag makes the host render, because both Promises show the same.
    await shownAfter(() => Object.assign(props, { input: second.promise, loading: true }));
    expect(log).toEqual(['nothing, loading, no error']);
    expect(
      await shownAfter(() => {
        second.resolve('w');
      }),
    ).toEqual(['w, loading, no error']);
  });

  it('keeps the data and gives the error when a Promise fails, and a new input clears it', async () => {
    const failing = defer();
    const { props } = mountHost({ input: 'v' });
    await shownAfter(() => (props.input = failing.promise));
    expect(
      await shownAfter(() => {
        failing.reject('offline');
      }),
    ).toEqual(['v, idle, offline']);
    expect(await shownAfter(() => (props.input = defer().promise))).toEqual(['v, loading, no error']);
  });

  it('follows the loading flags without a new input', async () => {
    const { props } = mountHost({ input: defer().promise });
    expect(await shownAfter(() => (props.autoLoading = false))).toEqual(['nothing, idle, no error']);
    expect(await shownAfter(() => (props.loading = true))).toEqual(['nothing, loading, no error']);
  });

  it('calls then of the same Promise once over 3 more renders', async () => {
    const then = vi.fn<PromiseLike<string>['then']>();
    const { props } = mountHost({ input: { then } as PromiseLike<string>, loading: false, autoLoading: false });
    await nextTask();
    expect(then).toHaveBeenCalledTimes(1);
    for (const loading of [true, false, true]) {
      expect(await shownAfter(() => (props.loading = loading))).toHaveLength(1);
    }
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('writes nothing after unmount', async () => {
    const pending = defer();
    const { unmount } = mountHost({ input: pending.promise });
    await nextTask();
    unmount();
    expect(
      await shownAfter(() => {
        pending.resolve('late');
      }),
    ).toEqual([]);
  });

  it('follows nothing after unmount, also for code that kept the binding', async () => {
    const pending = defer();
    let binding: AsyncDataBinding<string> | undefined;
    const { app } = mountApp({
      setup() {
        binding = useAsyncData({ getInput: () => pending.promise });
        return () => h('p');
      },
    });
    await nextTask();
    app.unmount();
    pending.resolve('late');
    await nextTask();
    expect(binding?.data.value).toBeUndefined();
    expect(binding?.loading.value).toBe(true);
  });

  it('gives the data as it was given, not a reactive copy', async () => {
    const given = [{ name: 'Berlin' }];
    const loaded = [{ name: 'Paris' }];
    const next = defer<typeof given>();
    const input = ref<'given' | 'loaded'>('given');
    let binding: AsyncDataBinding<typeof given> | undefined;
    mountApp({
      setup() {
        binding = useAsyncData({ getInput: () => (input.value === 'given' ? given : next.promise) });
        return () => h('p', binding?.data.value?.[0]?.name);
      },
    });
    await nextTask();
    expect(binding?.data.value).toBe(given);
    input.value = 'loaded';
    next.resolve(loaded);
    await nextTask();
    expect(binding?.data.value).toBe(loaded);
    expect(isReactive(binding?.data.value?.[0])).toBe(false);
  });

  it('renders once when the getter makes a new array on every call', async () => {
    const { container } = mountApp({
      setup() {
        const { data } = useAsyncData({ getInput: () => ['Berlin'] });
        return () => {
          log.push('render');
          return h('p', data.value?.[0]);
        };
      },
    });
    await nextTask();
    expect(container.textContent).toBe('Berlin');
    expect(log).toEqual(['render']);
  });
});

describe('useAsyncData in a KeepAlive', () => {
  function mountKept(input: string | PromiseLike<string>): {
    readonly props: HostProps;
    readonly show: (shown: boolean) => void;
    readonly container: HTMLElement;
  } {
    const props: HostProps = shallowReactive({ input });
    const shown = ref(true);
    const { container } = mountApp({
      render: () => h(KeepAlive, null, { default: () => (shown.value ? h(Host, { ...props }) : null) }),
    });
    return { props, show: (value) => (shown.value = value), container };
  }

  it('shows the result of a Promise that settled while the component was away', async () => {
    const next = defer();
    const { show, container } = mountKept(next.promise);
    await shownAfter(() => {
      show(false);
    });
    expect(container.textContent).toBe('');
    await shownAfter(() => {
      next.resolve('w');
    });
    await shownAfter(() => {
      show(true);
    });
    expect(container.textContent).toBe('w, idle, no error');
  });

  it('keeps the data when the component comes back with a new Promise, and follows that one', async () => {
    const next = defer();
    const { props, show, container } = mountKept('v');
    await shownAfter(() => {
      show(false);
    });
    expect(
      await shownAfter(() => {
        props.input = next.promise;
        show(true);
      }),
    ).toEqual(['v, loading, no error']);
    expect(
      await shownAfter(() => {
        next.resolve('w');
      }),
    ).toEqual(['w, idle, no error']);
    expect(container.textContent).toBe('w, idle, no error');
  });
});
