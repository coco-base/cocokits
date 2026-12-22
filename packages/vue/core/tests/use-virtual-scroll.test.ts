// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick, reactive, ref, type PropType } from 'vue';
import { resolveVirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll, type UseVirtualScrollOptions, type VirtualScrollBinding } from '../src/index';

const VIEWPORT = 100;
const ITEM = 20;
let binding: VirtualScrollBinding | undefined;

const List = defineComponent({
  props: {
    count: { type: Number, default: 1000 },
    measured: { type: Boolean, default: false },
    extra: { type: Object as PropType<Partial<UseVirtualScrollOptions>>, default: undefined },
  },
  setup(props) {
    const box = ref<HTMLElement | null>(null);
    const items = ref<HTMLElement | null>(null);
    const common = {
      getScrollElement: () => box.value,
      getItemsElement: () => items.value,
      getCount: () => props.count,
      overscan: 1,
      initialViewportSize: VIEWPORT,
    };
    const options = props.measured
      ? {
          ...common,
          estimatedItemSize: ITEM,
          getRenderedItems: () =>
            Array.from(items.value?.querySelectorAll<HTMLElement>('.item') ?? []).map((element, position) => {
              const top = (items.value?.getBoundingClientRect().top ?? 0) + position * ITEM;
              element.getBoundingClientRect = () => ({ top, height: ITEM, bottom: top + ITEM }) as DOMRect;
              return { element, index: Number(element.dataset['index']) };
            }),
        }
      : { ...common, itemSize: ITEM };
    const list = useVirtualScroll({
      ...options,
      ...(props.extra && { getKeptIndexes: (range) => props.extra?.getKeptIndexes?.(range) ?? [] }),
    });
    binding = list;
    return () =>
      h('div', { ref: box, class: 'box' }, [
        h(
          'div',
          { ref: items, class: 'items' },
          list.renderedWindow.value.indexes.map((index) => h('p', { key: index, class: 'item', 'data-index': index })),
        ),
      ]);
  },
});

interface Mounted {
  readonly root: HTMLElement;
  readonly props: { count: number };
  unmount(): void;
}

function mount(props: { measured?: boolean; extra?: Partial<UseVirtualScrollOptions> } = {}): Mounted {
  const state = reactive({ count: 1000, measured: false, ...props });
  const host = document.createElement('div');
  document.body.append(host);
  const app = createApp({ render: () => h(List, { ...state }) });
  app.mount(host);
  return {
    root: host,
    props: state,
    unmount: () => {
      app.unmount();
      host.remove();
    },
  };
}

const indexes = (root: HTMLElement): number[] =>
  Array.from(root.querySelectorAll<HTMLElement>('.item')).map((item) => Number(item.dataset['index']));

function geometry(root: HTMLElement): HTMLElement {
  const box = root.querySelector<HTMLElement>('.box');
  const items = root.querySelector<HTMLElement>('.items');
  if (!box || !items) throw new Error('list not rendered');
  Object.defineProperty(box, 'clientHeight', { get: () => VIEWPORT });
  items.getBoundingClientRect = () => ({ top: -box.scrollTop }) as DOMRect;
  box.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
  return box;
}

const expected = (scrollOffset: number, count = 1000): number[] => [
  ...resolveVirtualWindow({ count, getItemSize: () => ITEM, scrollOffset, viewportSize: VIEWPORT, overscan: 1 })
    .indexes,
];

afterEach(() => {
  binding = undefined;
  vi.restoreAllMocks();
});

describe('useVirtualScroll', () => {
  it('renders the window of offset 0 with the initial viewport size', async () => {
    const view = mount();
    await nextTick();
    expect(indexes(view.root)).toEqual(expected(0));
    expect(binding?.renderedWindow.value.range).toEqual({ start: 0, end: 6 });
    view.unmount();
  });

  for (const measured of [false, true]) {
    it(`follows a scroll to 3200 and to 6400 (${measured ? 'measured' : 'fixed'})`, async () => {
      const view = mount({ measured });
      const box = geometry(view.root);
      for (const offset of [3200, 6400]) {
        binding?.scrollToIndex(offset / ITEM, 'start');
        await nextTick();
        expect(box.scrollTop).toBe(offset);
        expect(indexes(view.root)).toEqual(expected(offset));
      }
      view.unmount();
    });
  }

  it('reads the count on every computation', async () => {
    const view = mount();
    view.props.count = 3;
    await nextTick();
    await nextTick();
    expect(indexes(view.root)).toEqual([0, 1, 2]);
    view.unmount();
  });

  it('destroys the instance on unmount', async () => {
    const view = mount();
    await nextTick();
    const box = geometry(view.root);
    expect(box.style.overflowAnchor).toBe('none');
    const before = binding;
    view.unmount();
    expect(box.style.overflowAnchor).toBe('');
    box.dispatchEvent(new Event('scroll'));
    before?.scrollToIndex(500, 'start');
    expect(box.scrollTop).toBe(0);
  });

  it('keeps the kept index rendered', async () => {
    const view = mount({ extra: { getKeptIndexes: () => [500] } });
    await nextTick();
    expect(indexes(view.root)).toContain(500);
    view.unmount();
  });
});
