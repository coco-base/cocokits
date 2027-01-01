// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { Activity, useLayoutEffect, type ReactElement } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncData, type UseAsyncDataOptions } from '../src/index';
import { nextTask, wrappers } from './helpers';

/** What each render of the host showed, in order. StrictMode renders twice. */
let log: string[] = [];
/** What React or the code printed as an error or a warning. */
let printed = vi.fn();

function Host(props: UseAsyncDataOptions<string>): ReactElement {
  const { data, loading, error } = useAsyncData(props);
  const shown = `${data ?? 'nothing'}, ${loading ? 'loading' : 'idle'}, ${(error as string | undefined) ?? 'no error'}`;
  log.push(shown);
  return <p>{shown}</p>;
}

/** Runs `run` in the layout effects of the commit. */
function AfterCommit({ run }: { readonly run: () => void }): null {
  useLayoutEffect(run, [run]);
  return null;
}

interface Deferred {
  readonly promise: Promise<string>;
  readonly resolve: (value: string) => void;
  readonly reject: (reason: unknown) => void;
}

function defer(): Deferred {
  let resolve: Deferred['resolve'] = () => undefined;
  let reject: Deferred['reject'] = () => undefined;
  const promise = new Promise<string>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

/** Runs the action and returns what the renders after it showed, without repeats. */
async function shownAfter(action: () => void): Promise<string[]> {
  log = [];
  await act(async () => {
    action();
    await nextTask();
  });
  return [...new Set(log)];
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  log = [];
  printed = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(printed);
  vi.spyOn(console, 'warn').mockImplementation(printed);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  expect(printed).not.toHaveBeenCalled();
});

describe.each(wrappers)('useAsyncData ($name)', ({ wrap }) => {
  it.each<{
    readonly title: string;
    readonly props: () => UseAsyncDataOptions<string>;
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
      const node = wrap(<Host {...props()} />);
      const container = document.body.appendChild(document.createElement('div'));
      container.innerHTML = renderToString(node);
      expect(container.textContent).toBe(first);

      log = [];
      const root = await act(async () => {
        const hydrated = hydrateRoot(container, node);
        await nextTask();
        return hydrated;
      });
      expect(log[0]).toBe(first);
      expect(container.textContent).toBe(mounted);
      expect([...new Set(log)]).toEqual(first === mounted ? [first] : [first, mounted]);
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  );

  it('shows a new value in the render that has it, and never the old one again', async () => {
    const view = render(wrap(<Host input="v1" />));
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input="v2" />));
      }),
    ).toEqual(['v2, idle, no error']);
  });

  it('keeps the value while a Promise is pending, and replaces it in one render', async () => {
    const next = defer();
    const view = render(wrap(<Host input="v" />));
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input={next.promise} />));
      }),
    ).toEqual(['v, loading, no error']);
    expect(
      await shownAfter(() => {
        next.resolve('w');
      }),
    ).toEqual(['w, idle, no error']);
  });

  it('ignores a pending Promise once a value replaced it', async () => {
    const old = defer();
    const view = render(wrap(<Host input={old.promise} />));
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input="v" />));
      }),
    ).toEqual(['v, idle, no error']);
    // No render at all: also the tracker of the first StrictMode effect writes nothing.
    expect(
      await shownAfter(() => {
        old.resolve('late');
      }),
    ).toEqual([]);
  });

  it('goes from a value through a Promise to a value, and ignores the Promise', async () => {
    const skipped = defer();
    const view = render(wrap(<Host input="v" />));
    await shownAfter(() => {
      view.rerender(wrap(<Host input={skipped.promise} />));
    });
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input="v2" />));
      }),
    ).toEqual(['v2, idle, no error']);
    expect(
      await shownAfter(() => {
        skipped.resolve('late');
      }),
    ).toEqual([]);
  });

  it('follows only the newest of two Promises', async () => {
    const first = defer();
    const second = defer();
    const view = render(wrap(<Host input="v" />));
    view.rerender(wrap(<Host input={first.promise} />));
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input={second.promise} />));
      }),
    ).toEqual(['v, loading, no error']);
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

  it('keeps the data and gives the error when a Promise fails, and a new input clears it', async () => {
    const failing = defer();
    const view = render(wrap(<Host input="v" />));
    view.rerender(wrap(<Host input={failing.promise} />));
    expect(
      await shownAfter(() => {
        failing.reject('offline');
      }),
    ).toEqual(['v, idle, offline']);
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input={defer().promise} />));
      }),
    ).toEqual(['v, loading, no error']);
  });

  it('follows the loading flags without a new input', async () => {
    const pending = defer().promise;
    const view = render(wrap(<Host input={pending} />));
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input={pending} autoLoading={false} />));
      }),
    ).toEqual(['nothing, idle, no error']);
    expect(
      await shownAfter(() => {
        view.rerender(wrap(<Host input={pending} autoLoading={false} loading />));
      }),
    ).toEqual(['nothing, loading, no error']);
  });

  it('does not start the same Promise again over 3 renders', async () => {
    const then = vi.fn<PromiseLike<string>['then']>();
    const thenable = { then } as PromiseLike<string>;
    const view = render(wrap(<Host input={thenable} />));
    await act(nextTask);
    const started = then.mock.calls.length;
    for (const loading of [true, false, true]) {
      view.rerender(wrap(<Host input={thenable} loading={loading} />));
      await act(nextTask);
    }
    expect(then).toHaveBeenCalledTimes(started);
    expect(log.at(-1)).toBe('nothing, loading, no error');
  });

  it('writes nothing after unmount', async () => {
    const pending = defer();
    const view = render(wrap(<Host input={pending.promise} />));
    view.unmount();
    expect(
      await shownAfter(() => {
        pending.resolve('late');
      }),
    ).toEqual([]);
  });

  it('keeps the data of a subtree that React hides and shows again', async () => {
    const tree = (mode: 'visible' | 'hidden', input: string | Promise<string>): ReactElement =>
      wrap(
        <Activity mode={mode}>
          <Host input={input} />
        </Activity>,
      );
    const next = defer();
    const view = render(tree('visible', 'v'));
    await shownAfter(() => {
      view.rerender(tree('hidden', 'v'));
    });
    expect(
      await shownAfter(() => {
        view.rerender(tree('visible', next.promise));
      }),
    ).toEqual(['v, loading, no error']);
    expect(
      await shownAfter(() => {
        next.resolve('w');
      }),
    ).toEqual(['w, idle, no error']);
  });
});

describe('useAsyncData without StrictMode', () => {
  it('calls then of a Promise once', async () => {
    const then = vi.fn<PromiseLike<string>['then']>();
    const thenable = { then } as PromiseLike<string>;
    const view = render(<Host input={thenable} />);
    for (let index = 0; index < 3; index += 1) view.rerender(<Host input={thenable} />);
    await act(nextTask);
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('ignores a Promise that settles between the commit that replaced it and the passive effects', async () => {
    // Without `act`, which would run the passive effects together with the commit.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    const first = defer();
    const second = defer();
    const settleFirst = (): void => {
      first.resolve('late');
    };
    const root = createRoot(document.createElement('div'));
    root.render(<Host input={first.promise} />);
    await vi.waitFor(() => {
      expect(log).toHaveLength(2);
    });
    log = [];
    root.render(
      <>
        <Host input={second.promise} />
        <AfterCommit run={settleFirst} />
      </>,
    );
    await vi.waitFor(() => {
      expect(log).not.toEqual([]);
    });
    await first.promise;
    second.resolve('w');
    await vi.waitFor(() => {
      expect(log.at(-1)).toBe('w, idle, no error');
    });
    expect([...new Set(log)]).toEqual(['nothing, loading, no error', 'w, idle, no error']);
    root.unmount();
  });

  it('renders once for a new value and once for a settled Promise', async () => {
    const next = defer();
    const view = render(<Host input="v1" />);
    log = [];
    view.rerender(<Host input="v2" />);
    expect(log).toHaveLength(1);
    view.rerender(<Host input={next.promise} />);
    expect(log).toHaveLength(2);
    await act(async () => {
      next.resolve('w');
      await nextTask();
    });
    expect(log).toHaveLength(3);
  });

  it('does not render in a loop when the host makes a new array in every render', () => {
    function Inline(): ReactElement {
      log.push('render');
      return <p>{useAsyncData({ input: ['Berlin'] }).data?.[0]}</p>;
    }
    const view = render(<Inline />);
    expect(view.container.textContent).toBe('Berlin');
    expect(log).toHaveLength(2);
  });
});
