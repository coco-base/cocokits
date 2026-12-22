// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { StrictMode, useEffect, useRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveVirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll, type UseVirtualScrollOptions, type VirtualScrollBinding } from '../src/index';
import { must } from './helpers';

const VIEWPORT = 100;
const ITEM = 20;
let binding: VirtualScrollBinding | undefined;

interface ListProps {
  readonly count?: number;
  readonly measured?: boolean;
  readonly extra?: Partial<UseVirtualScrollOptions>;
}

function List({ count = 1000, measured = false, extra }: ListProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const common = {
    getScrollElement: () => box.current,
    getItemsElement: () => items.current,
    getCount: () => count,
    overscan: 1,
    initialViewportSize: VIEWPORT,
  };
  const options = measured
    ? {
        ...common,
        estimatedItemSize: ITEM,
        getRenderedItems: () =>
          Array.from(items.current?.querySelectorAll<HTMLElement>('.item') ?? []).map((element, position) => {
            const top = (items.current?.getBoundingClientRect().top ?? 0) + position * ITEM;
            element.getBoundingClientRect = () => ({ top, height: ITEM, bottom: top + ITEM }) as DOMRect;
            return { element, index: Number(element.dataset['index']) };
          }),
      }
    : { ...common, itemSize: ITEM };
  const list = useVirtualScroll({ ...options, ...extra } as UseVirtualScrollOptions);
  useEffect(() => {
    binding = list;
  });
  return (
    <div ref={box} className="box">
      <div ref={items} className="items">
        {list.renderedWindow.indexes.map((index) => (
          <p key={index} className="item" data-index={index} />
        ))}
      </div>
    </div>
  );
}

const indexes = (container: HTMLElement): number[] =>
  Array.from(container.querySelectorAll<HTMLElement>('.item')).map((item) => Number(item.dataset['index']));

function geometry(container: HTMLElement): HTMLElement {
  const box = must(container.querySelector<HTMLElement>('.box'));
  Object.defineProperty(box, 'clientHeight', { get: () => VIEWPORT });
  must(box.querySelector<HTMLElement>('.items')).getBoundingClientRect = () => ({ top: -box.scrollTop }) as DOMRect;
  box.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
  return box;
}

const expected = (scrollOffset: number, count = 1000): number[] => [
  ...resolveVirtualWindow({ count, getItemSize: () => ITEM, scrollOffset, viewportSize: VIEWPORT, overscan: 1 })
    .indexes,
];

afterEach(() => {
  cleanup();
  binding = undefined;
  vi.restoreAllMocks();
});

describe('useVirtualScroll', () => {
  it('renders the window of offset 0 with the initial viewport size', () => {
    const { container } = render(<List />);
    expect(indexes(container)).toEqual(expected(0));
    expect(binding?.renderedWindow.range).toEqual({ start: 0, end: 6 });
  });

  for (const measured of [false, true]) {
    it(`follows a scroll to 3200 and to 6400 (${measured ? 'measured' : 'fixed'})`, () => {
      const { container } = render(<List measured={measured} />);
      const box = geometry(container);
      for (const offset of [3200, 6400]) {
        act(() => {
          binding?.scrollToIndex(offset / ITEM, 'start');
        });
        expect(box.scrollTop).toBe(offset);
        expect(indexes(container)).toEqual(expected(offset));
      }
    });
  }

  it('reads the count on every computation', () => {
    const { container, rerender } = render(<List />);
    rerender(<List count={3} />);
    expect(indexes(container)).toEqual([0, 1, 2]);
  });

  it('reads the latest getters', () => {
    const first = vi.fn(() => []);
    const second = vi.fn(() => [500]);
    const { container, rerender } = render(<List extra={{ getKeptIndexes: first }} />);
    rerender(<List extra={{ getKeptIndexes: second }} />);
    expect(second).toHaveBeenCalled();
    expect(indexes(container)).toContain(500);
  });

  it('destroys the instance on unmount', () => {
    const { container, unmount } = render(<List />);
    const box = geometry(container);
    expect(box.style.overflowAnchor).toBe('none');
    const before = binding;
    unmount();
    expect(box.style.overflowAnchor).toBe('');
    box.dispatchEvent(new Event('scroll'));
    before?.scrollToIndex(500, 'start');
    expect(box.scrollTop).toBe(0);
  });

  it('leaves one live instance after StrictMode runs the effects twice', () => {
    const add = vi.spyOn(HTMLElement.prototype, 'addEventListener');
    const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener');
    const { container, unmount } = render(
      <StrictMode>
        <List />
      </StrictMode>,
    );
    const box = must(container.querySelector<HTMLElement>('.box'));
    const scrolls = (spy: typeof add): number =>
      spy.mock.calls.filter(([type], call) => type === 'scroll' && spy.mock.contexts[call] === box).length;
    expect(scrolls(add) - scrolls(remove)).toBe(1);
    expect(box.style.overflowAnchor).toBe('none');
    expect(indexes(container)).toEqual(expected(0));
    unmount();
    expect(scrolls(add) - scrolls(remove)).toBe(0);
    expect(box.style.overflowAnchor).toBe('');
  });
});
