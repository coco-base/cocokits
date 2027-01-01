import { act } from '@testing-library/react';
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { resolveVirtualWindow, type VirtualItemElement, type VirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll, type UseVirtualScrollOptions, type VirtualScrollBinding } from '../src/index';
import { must } from './helpers';
import { indexOf, VIEWPORT } from './virtual-layout';

/** The fixed size, and the estimate of the measured list. */
export const ITEM = 20;
/** The size a row of the measured list really has. */
export const REAL = 30;

export interface Item {
  readonly name: string;
  readonly size: number;
}

export const itemsOf = (count: number, name = 'Item', size: number = ITEM): readonly Item[] =>
  Array.from({ length: count }, (_, index) => ({ name: `${name} ${String(index)}`, size }));

export interface ListProps {
  readonly items?: readonly Item[] | undefined;
  readonly measured?: boolean;
  /** Renders the box with `display: none`. */
  readonly hidden?: boolean;
  /** Renders 40 px above the items. */
  readonly header?: boolean;
  readonly overscan?: number | undefined;
  readonly extra?: Partial<UseVirtualScrollOptions> | undefined;
}

/** What the list gave at its last render, and every window it rendered. */
export const seen: { binding: VirtualScrollBinding | undefined; windows: VirtualWindow[] } = {
  binding: undefined,
  windows: [],
};

export const rowsIn = (element: HTMLElement | null): VirtualItemElement[] =>
  Array.from(element?.querySelectorAll<HTMLElement>('.item') ?? []).map((row) => ({
    element: row,
    index: indexOf(row),
  }));

export interface RowsProps extends Omit<ListProps, 'hidden' | 'header'> {
  readonly box: RefObject<HTMLElement | null>;
  readonly itemsElement: RefObject<HTMLElement | null>;
}

/** Calls the hook for a box of any component. */
export function useList({
  items = defaultItems,
  measured,
  extra,
  box,
  itemsElement,
  ...rest
}: RowsProps): VirtualWindow {
  const common = {
    getScrollElement: () => box.current,
    getItemsElement: () => itemsElement.current,
    getCount: () => items.length,
    overscan: 'overscan' in rest ? rest.overscan : 1,
    initialViewportSize: VIEWPORT,
  };
  const size = measured
    ? { estimatedItemSize: ITEM, getRenderedItems: () => rowsIn(itemsElement.current) }
    : { itemSize: ITEM };
  const binding = useVirtualScroll({ ...common, ...size, ...extra } as UseVirtualScrollOptions);
  useEffect(() => {
    seen.binding = binding;
    seen.windows.push(binding.renderedWindow);
  });
  return binding.renderedWindow;
}

const defaultItems = itemsOf(1000);

/** A row reads its item, as the rows of an app do: an index that is gone throws. */
export function rows(indexes: readonly number[], items: readonly Item[] = defaultItems): ReactElement[] {
  return indexes.map((index) => (
    <p key={index} className="item" data-index={index} tabIndex={-1}>
      {must(items[index]).name}
    </p>
  ));
}

export function List({ hidden = false, header = false, ...props }: ListProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const itemsElement = useRef<HTMLDivElement>(null);
  const { indexes, spaceBefore, spaceAfter } = useList({ ...props, box, itemsElement });
  return (
    <div ref={box} className="box" style={{ display: hidden ? 'none' : 'block' }}>
      {header && <div className="header" />}
      <div ref={itemsElement} className="items" style={{ paddingBlockStart: spaceBefore, paddingBlockEnd: spaceAfter }}>
        {rows(indexes, props.items)}
      </div>
    </div>
  );
}

export const find = (container: HTMLElement, selector: string): HTMLElement =>
  must(container.querySelector<HTMLElement>(selector));

export const rowAt = (container: HTMLElement, index: number): HTMLElement =>
  find(container, `.item[data-index="${String(index)}"]`);

export const indexesIn = (container: HTMLElement): number[] =>
  Array.from(container.querySelectorAll('.item')).map(indexOf);

/** The length of the scroll content: the written space and the rows. */
export const lengthOf = (container: HTMLElement): number => find(container, '.items').offsetHeight;

/** The window of the cdk for the fixed size. */
export const windowAt = (scrollOffset: number, count = 1000): VirtualWindow =>
  resolveVirtualWindow({ count, getItemSize: () => ITEM, scrollOffset, viewportSize: VIEWPORT, overscan: 1 });

/** Waits until the work of an animation frame is done. */
export async function nextFrame(): Promise<void> {
  await act(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      }),
  );
}

/** Scrolls as a user does. */
export async function userScroll(box: HTMLElement, top: number): Promise<void> {
  box.scrollTop = top;
  box.dispatchEvent(new Event('scroll'));
  await nextFrame();
}
