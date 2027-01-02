// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from '@testing-library/react';
import { Activity, Suspense, use, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { must, wrappers } from './helpers';
import { installLayout } from './virtual-layout';
import {
  find,
  indexesIn,
  ITEM,
  itemsOf,
  lengthOf,
  List,
  nextFrame,
  REAL,
  rowAt,
  rows,
  seen,
  useList,
  userScroll,
  type ListProps,
  type RowsProps,
} from './virtual-list';

let removeLayout: () => void = () => undefined;

beforeEach(() => {
  removeLayout = installLayout(() => REAL);
});

afterEach(() => {
  cleanup();
  removeLayout();
  seen.binding = undefined;
  seen.windows = [];
  vi.restoreAllMocks();
});

/** The rows of a box that a parent component owns. The space is two elements inside, as in a table. */
function Rows(props: RowsProps): ReactElement {
  const { indexes, spaceBefore, spaceAfter } = useList(props);
  return (
    <>
      <div style={{ paddingBlockStart: spaceBefore }} />
      {rows(indexes)}
      <div style={{ paddingBlockStart: spaceAfter }} />
    </>
  );
}

function ParentBox({ id }: { readonly id?: string }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const itemsElement = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="box">
      <div ref={itemsElement} className="items">
        <Rows key={id} measured box={box} itemsElement={itemsElement} />
      </div>
    </div>
  );
}

/** Its ref functions are new at each render, so the refs are null for a moment in each commit. */
function InlineRefsBox({ items, extra }: Pick<ListProps, 'items' | 'extra'>): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const itemsElement = useRef<HTMLDivElement>(null);
  const [, setLength] = useState(0);
  // Renders once more before the paint when the data changed, so the refs are null in that commit too.
  useLayoutEffect(() => {
    setLength((itemsElement.current?.offsetHeight ?? 0) + (items?.length ?? 0));
  }, [items]);
  return (
    <div
      ref={(element) => {
        box.current = element;
      }}
      className="box"
    >
      <div
        ref={(element) => {
          itemsElement.current = element;
        }}
        className="items"
      >
        <Rows measured items={items} extra={extra} box={box} itemsElement={itemsElement} />
      </div>
    </div>
  );
}

const isAttached = (box: HTMLElement): boolean => box.style.getPropertyValue('overflow-anchor') === 'none';

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 100));

/** Runs the app as a browser does, without `act`. `reads` is what `read` gives after each change, before the paint. */
async function readBeforePaint<T>(app: ReactElement, read: (host: HTMLElement) => T) {
  const host = document.createElement('div');
  document.body.append(host);
  const reads: T[] = [];
  // It reports in a microtask, and a browser paints only after those.
  const observer = new MutationObserver(() => {
    reads.push(read(host));
  });
  observer.observe(host, { childList: true, subtree: true });
  const root = createRoot(host);
  root.render(app);
  await settled();
  const stop = async () => {
    observer.disconnect();
    root.unmount();
    await settled();
    host.remove();
  };
  return { host, reads, stop };
}

describe('useVirtualScroll before the paint', () => {
  const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  beforeEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = false;
  });
  afterEach(() => {
    env.IS_REACT_ACT_ENVIRONMENT = true;
  });

  for (const { name, wrap } of wrappers) {
    it(`measures the first rows (${name})`, async () => {
      const { reads, stop } = await readBeforePaint(wrap(<List measured />), (host) => indexesIn(host).length);
      await stop();
      // The first render has six rows of the estimated size. Five rows of the real size are enough.
      expect([...new Set(reads)]).toEqual([5]);
    });

    it(`measures the first rows in a box of a parent component (${name})`, async () => {
      const { reads, stop } = await readBeforePaint(wrap(<ParentBox />), (host) => indexesIn(host).length);
      await stop();
      expect([...new Set(reads)]).toEqual([5]);
    });

    it(`puts the rows back at their place after a scroll (${name})`, async () => {
      // Row 156 is new and grows by 10 px above row 157, which starts at 3200.
      const top = (host: HTMLElement) => host.querySelector('[data-index="157"]')?.getBoundingClientRect().top;
      const { host, reads, stop } = await readBeforePaint(wrap(<List measured />), top);
      reads.length = 0;
      const box = find(host, '.box');
      box.scrollTop = 3200;
      box.dispatchEvent(new Event('scroll'));
      await settled();
      await stop();
      expect([...new Set(reads)]).toEqual([0]);
    });
  }
});

describe('useVirtualScroll in a box of a parent component', () => {
  for (const { name, wrap } of wrappers) {
    it(`attaches at the first mount (${name})`, async () => {
      const { container } = render(wrap(<ParentBox />));
      const box = find(container, '.box');
      expect(isAttached(box)).toBe(true);
      expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4]);
      await userScroll(box, 3200);
      expect(rowAt(container, 157).getBoundingClientRect().top).toBe(0);
    });
  }

  for (const { name, extra } of [
    { name: 'with an items element', extra: {} },
    { name: 'without an items element', extra: { getItemsElement: undefined } },
  ]) {
    it(`keeps the place when the parent sets its refs again at each render (${name})`, async () => {
      const { container, rerender } = render(<InlineRefsBox extra={extra} />);
      const box = find(container, '.box');
      await userScroll(box, 3200);
      rerender(<InlineRefsBox extra={extra} />);
      expect(box.scrollTop).toBe(3210);
      expect(isAttached(box)).toBe(true);
      await userScroll(box, 6400);
      expect(indexesIn(container)).toContain(313);
    });
  }

  it('follows the count when the parent sets its refs again twice before the paint', () => {
    const { container, rerender } = render(<InlineRefsBox items={itemsOf(50)} />);
    rerender(<InlineRefsBox items={itemsOf(100)} />);
    // Six items were measured.
    expect(lengthOf(container)).toBe(100 * ITEM + 60);
  });

  it('stays at the top when only the ref of the items element is missing', () => {
    function Items({ box }: { readonly box: HTMLElement }): ReactElement {
      const itemsElement = useRef<HTMLDivElement>(null);
      return (
        <div
          ref={(element) => {
            itemsElement.current = element;
          }}
          className="items"
        >
          <Rows measured box={{ current: box }} itemsElement={itemsElement} />
        </div>
      );
    }
    function App(): ReactElement {
      const [box, setBox] = useState<HTMLElement | null>(null);
      return (
        <div ref={setBox} className="box">
          <div className="header" />
          {box && <Items box={box} />}
        </div>
      );
    }
    const { container, rerender } = render(<App />);
    rerender(<App />);
    expect(isAttached(find(container, '.box'))).toBe(true);
    expect(find(container, '.box').scrollTop).toBe(0);
  });

  it('renders once per render of the parent when there is never a box', () => {
    const none = { current: null };
    const { container, rerender } = render(<Rows box={none} itemsElement={none} />);
    expect(indexesIn(container)).toHaveLength(6);
    seen.windows = [];
    rerender(<Rows box={none} itemsElement={none} />);
    expect(seen.windows).toHaveLength(1);
  });

  it('keeps the box attached when the list gets a new key', () => {
    const { container, rerender, unmount } = render(<ParentBox id="a" />);
    const box = find(container, '.box');
    rerender(<ParentBox id="b" />);
    expect(isAttached(box)).toBe(true);
    unmount();
    expect(isAttached(box)).toBe(false);
  });
});

describe('useVirtualScroll in Suspense', () => {
  for (const { name, list } of [
    { name: 'its own box', list: <List measured /> },
    { name: 'a box of a parent component', list: <ParentBox /> },
  ]) {
    it(`works again after the fallback, in ${name}`, async () => {
      let finish: () => void = () => undefined;
      const data = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const Wait = ({ on }: { readonly on: boolean }): null => {
        if (on) use(data);
        return null;
      };
      const app = (on: boolean) => (
        <Suspense fallback="Loading">
          {list}
          <Wait on={on} />
        </Suspense>
      );
      const { container, rerender } = render(app(false));
      const box = find(container, '.box');
      await userScroll(box, 3200);

      await act(async () => {
        rerender(app(true));
        await Promise.resolve();
      });
      expect(box.style.display).toBe('none');
      // The refs are null now, so this event takes the list off the box.
      box.dispatchEvent(new Event('scroll'));
      await nextFrame();
      await act(async () => {
        finish();
        await data;
      });
      await waitFor(() => {
        expect(box.style.display).not.toBe('none');
      });
      expect(isAttached(box)).toBe(true);
      await userScroll(box, 6400);
      expect(box.scrollTop).toBeGreaterThan(6300);
      expect(rowAt(container, 313)).toBeTruthy();
    });
  }
});

describe('useVirtualScroll in Activity', () => {
  it('renders the rows at the offset of the box when it shows again', async () => {
    const app = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <List />
      </Activity>
    );
    const { container, rerender } = render(app('visible'));
    const box = find(container, '.box');
    await userScroll(box, 3200);
    rerender(app('hidden'));
    // The list stopped, and the browser drops the offset of an element without a box.
    box.scrollTop = 0;
    rerender(app('visible'));
    expect(box.scrollTop).toBe(0);
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('useVirtualScroll in StrictMode', () => {
  it('leaves one live instance after the effects run twice', () => {
    const add = vi.spyOn(HTMLElement.prototype, 'addEventListener');
    const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener');
    const { container, unmount } = render(must(wrappers[1]).wrap(<List />));
    const box = find(container, '.box');
    const scrolls = (spy: typeof add): number =>
      spy.mock.calls.filter(([type], call) => type === 'scroll' && spy.mock.contexts[call] === box).length;
    expect(scrolls(add) - scrolls(remove)).toBe(1);
    expect(isAttached(box)).toBe(true);
    unmount();
    expect(scrolls(add) - scrolls(remove)).toBe(0);
    expect(isAttached(box)).toBe(false);
  });
});
