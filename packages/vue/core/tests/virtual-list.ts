import {
  createApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  watchEffect,
  type Component,
  type PropType,
  type Ref,
  type VNode,
} from 'vue';
import { resolveVirtualWindow, type VirtualItemElement, type VirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll, type UseVirtualScrollOptions, type VirtualScrollBinding } from '../src/index';
import { indexOf, VIEWPORT } from './virtual-layout';

/** The fixed size, and the estimate of the measured list. */
export const ITEM = 20;
/** The size a row of the measured list really has. */
export const REAL = 30;

export interface Item {
  readonly name: string;
  readonly size: number;
}

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.');
  return value;
}

export const itemsOf = (count: number, name = 'Item', size: number = ITEM): Item[] =>
  Array.from({ length: count }, (_, index) => ({ name: `${name} ${String(index)}`, size }));

const defaultItems = itemsOf(1000);

export interface ListProps {
  readonly items?: readonly Item[];
  readonly measured?: boolean;
  /** Renders the box with `display: none`. */
  readonly hidden?: boolean;
  /** Renders 40 px above the items. */
  readonly header?: boolean;
  readonly extra?: Partial<UseVirtualScrollOptions> | undefined;
}

/** What the last list gave, and the window of each render. */
export const seen: { binding: VirtualScrollBinding | undefined; windows: VirtualWindow[] } = {
  binding: undefined,
  windows: [],
};

const rowsIn = (element: HTMLElement | null): VirtualItemElement[] =>
  Array.from(element?.querySelectorAll<HTMLElement>('.item') ?? []).map((row) => ({
    element: row,
    index: indexOf(row),
  }));

const listProps = {
  items: { type: Array as PropType<readonly Item[]>, default: () => defaultItems },
  measured: { type: Boolean, default: false },
  hidden: { type: Boolean, default: false },
  header: { type: Boolean, default: false },
  extra: { type: Object as PropType<Partial<UseVirtualScrollOptions>>, default: undefined },
};

/** Calls the composable for a box of any component. */
function useList(
  props: Required<Omit<ListProps, 'extra'>> & Pick<ListProps, 'extra'>,
  box: Ref<HTMLElement | null>,
  itemsElement: Ref<HTMLElement | null>,
): () => VirtualWindow {
  const common = {
    getScrollElement: () => box.value,
    getItemsElement: () => itemsElement.value,
    getCount: () => props.items.length,
    overscan: 1,
    initialViewportSize: VIEWPORT,
  };
  const size = props.measured
    ? { estimatedItemSize: ITEM, getRenderedItems: () => rowsIn(itemsElement.value) }
    : { itemSize: ITEM };
  const options = reactive({ ...common, ...size }) as UseVirtualScrollOptions;
  // An option can change or come later.
  watchEffect(() => Object.assign(options, props.extra), { flush: 'sync' });
  const binding = useVirtualScroll(options);
  seen.binding = binding;
  return () => {
    const rendered = binding.renderedWindow.value;
    seen.windows.push(rendered);
    return rendered;
  };
}

/** A row reads its item, as the rows of an app do: an index that is gone throws. */
const rows = (indexes: readonly number[], items: readonly Item[]): VNode[] =>
  indexes.map((index) =>
    h('p', { key: index, class: 'item', 'data-index': index, tabindex: -1 }, must(items[index]).name),
  );

const spaceOf = ({ spaceBefore, spaceAfter }: VirtualWindow) => ({
  paddingBlockStart: `${String(spaceBefore)}px`,
  paddingBlockEnd: `${String(spaceAfter)}px`,
});

export const List = defineComponent({
  props: listProps,
  setup(props) {
    const box = ref<HTMLElement | null>(null);
    const itemsElement = ref<HTMLElement | null>(null);
    const read = useList(props, box, itemsElement);
    return () => {
      const rendered = read();
      return h('div', { ref: box, class: 'box', style: { display: props.hidden ? 'none' : 'block' } }, [
        props.header ? h('div', { class: 'header' }) : null,
        h('div', { ref: itemsElement, class: 'items', style: spaceOf(rendered) }, rows(rendered.indexes, props.items)),
      ]);
    };
  },
});

const Rows = defineComponent({
  props: {
    ...listProps,
    box: { type: Object as PropType<Ref<HTMLElement | null>>, required: true },
    itemsElement: { type: Object as PropType<Ref<HTMLElement | null>>, required: true },
  },
  setup(props) {
    const read = useList(props, props.box, props.itemsElement);
    return () => {
      const { indexes, spaceBefore, spaceAfter } = read();
      return [
        h('div', { style: { paddingBlockStart: `${String(spaceBefore)}px` } }),
        rows(indexes, props.items),
        h('div', { style: { paddingBlockStart: `${String(spaceAfter)}px` } }),
      ];
    };
  },
});

/** The box belongs to the parent of the list. The space is two elements inside, as in a table. */
export const ParentBox = defineComponent({
  setup() {
    const elements = { box: ref<HTMLElement | null>(null), itemsElement: ref<HTMLElement | null>(null) };
    return () =>
      h('div', { ref: elements.box, class: 'box' }, [
        h('div', { ref: elements.itemsElement, class: 'items' }, [h(Rows, { ...elements, measured: true })]),
      ]);
  },
});

export interface Rendered {
  readonly container: HTMLElement;
  readonly rerender: (props: ListProps) => Promise<void>;
  readonly unmount: () => void;
}

const mounted = new Set<Rendered>();

export async function render(props: ListProps = {}, component: Component = List): Promise<Rendered> {
  const current = shallowRef(props);
  const container = document.createElement('div');
  document.body.append(container);
  const app = createApp({ render: () => h(component, { ...current.value }) });
  app.mount(container);
  const view: Rendered = {
    container,
    rerender: async (next) => {
      current.value = next;
      await nextTick();
    },
    unmount: () => {
      if (!mounted.delete(view)) return;
      app.unmount();
      container.remove();
    },
  };
  mounted.add(view);
  await nextTick();
  return view;
}

/** Unmounts every list and forgets what it gave. */
export function cleanup(): void {
  mounted.forEach((view) => {
    view.unmount();
  });
  seen.binding = undefined;
  seen.windows = [];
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
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
  await nextTick();
}

/** Scrolls as a user does. */
export async function userScroll(box: HTMLElement, top: number): Promise<void> {
  box.scrollTop = top;
  box.dispatchEvent(new Event('scroll'));
  await nextFrame();
}
