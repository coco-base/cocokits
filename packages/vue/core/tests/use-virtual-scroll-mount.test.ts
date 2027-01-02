// @vitest-environment jsdom
import { defineComponent, h, KeepAlive, nextTick, onBeforeMount, reactive, ref, watchEffect } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVirtualScroll } from '../src/index';
import { installLayout } from './virtual-layout';
import {
  cleanup,
  find,
  indexesIn,
  itemsOf,
  lengthOf,
  List,
  ParentBox,
  REAL,
  render,
  rowAt,
  seen,
  userScroll,
} from './virtual-list';

let removeLayout: () => void = () => undefined;

beforeEach(() => {
  removeLayout = installLayout(() => REAL);
});

afterEach(() => {
  cleanup();
  removeLayout();
  vi.unstubAllGlobals();
});

describe('useVirtualScroll in its component tree', () => {
  it('attaches at the first mount to a box of a parent component', async () => {
    const { container } = await render({}, ParentBox);
    const box = find(container, '.box');
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('none');
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4]);
    await userScroll(box, 3200);
    expect(rowAt(container, 157).getBoundingClientRect().top).toBe(0);
  });

  it('renders once when the count grows, and not at all when nothing changed', async () => {
    const items = reactive(itemsOf(50));
    const { container } = await render({ items });
    seen.windows = [];
    items.push(...itemsOf(50));
    await nextTick();
    expect(seen.windows).toHaveLength(1);
    // The same count again, and an item that is not rendered.
    items.splice(60, 1, ...itemsOf(1, 'New'));
    await nextTick();
    expect(seen.windows).toHaveLength(1);
    expect(lengthOf(container)).toBeGreaterThan(0);
  });

  it('asks for more when only the key of the last item is new', async () => {
    // No row reads the query.
    const query = ref('a');
    const onEndReached = vi.fn();
    const getKey = (index: number): string => `${query.value} ${String(index)}`;
    await render({ items: itemsOf(3), extra: { onEndReached, getKey } });
    expect(onEndReached).toHaveBeenCalledTimes(1);
    query.value = 'b';
    await nextTick();
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });

  it('follows a kept index that the template does not read', async () => {
    const active = ref(0);
    const { container } = await render({ extra: { getKeptIndexes: () => [active.value] } });
    active.value = 500;
    await nextTick();
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4, 5, 500]);
  });

  it('follows a count that changes before the list is mounted', async () => {
    const count = ref(5);
    const App = defineComponent({
      setup() {
        const { renderedWindow } = useVirtualScroll({
          getScrollElement: () => null,
          getCount: () => count.value,
          itemSize: 20,
          initialViewportSize: 100,
        });
        onBeforeMount(() => {
          count.value = 1000;
        });
        return () => h('p', renderedWindow.value.spaceAfter);
      },
    });
    const { container } = await render({}, App);
    expect(container.textContent).toBe(String(992 * 20));
  });

  it('measures no old row under the key of a new item', async () => {
    removeLayout();
    // The size belongs to the item that the row shows.
    removeLayout = installLayout((index) =>
      document.querySelector(`[data-index="${String(index)}"]`)?.textContent.startsWith('New') ? 20 : 60,
    );
    const items = reactive(itemsOf(50));
    await render({ measured: true, items, extra: { getKey: (index) => items[index]?.name ?? index } });
    items.unshift(...itemsOf(5, 'New'));
    await nextTick();
    // Items 0 to 3 were never rendered, so they count as their estimate.
    expect(seen.windows.at(-1)).toMatchObject({ range: { start: 4 }, spaceBefore: 4 * 20 });
  });

  it('scrolls once when an effect of the app calls scrollToIndex', async () => {
    const items = reactive(itemsOf(1000));
    await render({ items });
    const target = ref(5);
    const run = vi.fn(() => {
      seen.binding?.scrollToIndex(target.value, 'start');
    });
    const stop = watchEffect(run);
    items.push(...itemsOf(1));
    await nextTick();
    expect(run).toHaveBeenCalledTimes(1);
    target.value = 6;
    await nextTick();
    expect(run).toHaveBeenCalledTimes(2);
    stop();
  });

  it('asks for no key of an empty list', async () => {
    const getKey = vi.fn((index: number) => index);
    const { container, rerender } = await render({ items: [], extra: { getKey } });
    await rerender({ items: itemsOf(3), extra: { getKey } });
    expect(indexesIn(container)).toEqual([0, 1, 2]);
    await rerender({ items: [], extra: { getKey } });
    expect(indexesIn(container)).toEqual([]);
    expect(getKey).toHaveBeenCalled();
    expect(getKey).not.toHaveBeenCalledWith(-1);
  });

  it('reads an option that is a getter at each use', async () => {
    const App = defineComponent({
      props: { hidden: Boolean },
      setup(props) {
        const { renderedWindow } = useVirtualScroll({
          getScrollElement: () => null,
          getCount: () => 1000,
          itemSize: 20,
          get getKeptIndexes() {
            return props.hidden ? () => [500] : undefined;
          },
        });
        return () => h('p', { hidden: props.hidden }, renderedWindow.value.indexes.join(' '));
      },
    });
    const { container, rerender } = await render({}, App);
    expect(container.textContent).toBe('0 1 2 3');
    await rerender({ hidden: true });
    expect(container.textContent).toBe('0 1 2 3 500');
  });

  it('is at the same place after KeepAlive put it away', async () => {
    const resized: (() => void)[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized.push(callback);
        }
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
    const resize = async (): Promise<void> => {
      resized.forEach((callback) => {
        callback();
      });
      await nextTick();
    };
    const App = defineComponent({
      props: { hidden: Boolean },
      setup: (props) => () => h(KeepAlive, () => (props.hidden ? h('i') : h(List, { measured: true }))),
    });
    const { container, rerender } = await render({}, App);
    const box = find(container, '.box');
    await userScroll(box, 3200);
    const before = { top: box.scrollTop, indexes: indexesIn(container) };
    expect(before.top).toBe(3210);

    await rerender({ hidden: true });
    expect(box.isConnected).toBe(false);
    await resize();
    box.scrollTop = 0;
    await rerender({});
    await resize();
    expect(find(container, '.box')).toBe(box);
    expect({ top: box.scrollTop, indexes: indexesIn(container) }).toEqual(before);
  });
});
