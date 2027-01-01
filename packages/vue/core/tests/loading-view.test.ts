// @vitest-environment jsdom
import { Comment, defineComponent, Fragment, ref, shallowRef, Text, type PropType, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAsyncData } from '../src/index';
import { cleanUp, defer, mountApp, nextTask, watchConsole } from './loading-helpers';

type Items = readonly string[] | Promise<readonly string[]>;

/** Whether the nodes draw nothing: comments, which a closed `v-if` leaves too, and text without a character. */
function isEmptyContent(nodes: readonly VNode[]): boolean {
  return nodes.every((node) => {
    if (node.type === Comment) return true;
    if (node.type === Text) return typeof node.children === 'string' && node.children.trim() === '';
    return node.type === Fragment && (!Array.isArray(node.children) || isEmptyContent(node.children as VNode[]));
  });
}

/** A list with the loading view of the components: after the rows, the slot or else the default. */
const ListHost = defineComponent({
  props: { items: { type: null as unknown as PropType<Items>, default: undefined } },
  setup(props, { slots }) {
    const { data, loading } = useAsyncData<readonly string[]>({ getInput: () => props.items });
    // `<slot>` shows its default for an empty slot too, so an empty one is found here, in the render.
    const hasLoadingView = (): boolean => {
      const content = slots['loading-view']?.();
      return content === undefined || !isEmptyContent(content);
    };
    return { data, loading, hasLoadingView };
  },
  template: `
    <div class="cck-host" :data-loading="loading ? '' : undefined">
      <p v-for="item in data" :key="item">{{ item }}</p>
      <div v-if="loading && hasLoadingView()" class="cck-host__loading-view">
        <slot name="loading-view"><span class="cck-host__loading-indicator" aria-hidden="true" />Loading…</slot>
      </div>
    </div>
  `,
});

const host = (): Element | null => document.querySelector('.cck-host');
const loadingView = (): Element | null => document.querySelector('.cck-host__loading-view');
const indicator = (): Element | null => document.querySelector('.cck-host__loading-indicator');

const items = shallowRef<Items>([]);
/** What the slot content of a test shows. */
const isOpen = ref(false);

/** Mounts `<ListHost>` with the template source as its content. */
function mountList(content: string): void {
  mountApp({
    components: { ListHost },
    setup: () => ({ items, isOpen }),
    template: `<ListHost :items="items">${content}</ListHost>`,
  });
}

beforeEach(() => {
  watchConsole();
  items.value = defer<readonly string[]>().promise;
  isOpen.value = false;
});
afterEach(cleanUp);

describe('the loading view of a host', () => {
  it('shows the default view without the slot', () => {
    mountList('');
    expect(host()?.hasAttribute('data-loading')).toBe(true);
    expect(loadingView()?.textContent).toBe('Loading…');
    expect(indicator()).not.toBeNull();
    expect(loadingView()?.contains(indicator())).toBe(true);
  });

  it.each([
    { title: 'an element', content: '<template #loading-view><em>Please wait</em></template>' },
    { title: 'a text', content: '<template #loading-view>Please wait</template>' },
    { title: 'a comment and a text', content: '<template #loading-view><!-- note -->Please wait</template>' },
    {
      title: 'a list',
      content: `<template #loading-view><b v-for="word in ['Please ', 'wait']" :key="word">{{ word }}</b></template>`,
    },
  ])('shows $title in place of the default view', ({ content }) => {
    mountList(content);
    expect(loadingView()?.textContent).toBe('Please wait');
    expect(indicator()).toBeNull();
  });

  it.each([
    { title: 'an empty template', content: '<template #loading-view />' },
    { title: 'only comments', content: '<template #loading-view><!-- one --><!-- two --></template>' },
    { title: 'a closed v-if', content: '<template #loading-view><em v-if="isOpen">Wait</em></template>' },
    { title: 'an empty v-for', content: '<template #loading-view><em v-for="n in 0" :key="n">Wait</em></template>' },
    { title: 'an empty text', content: `<template #loading-view>{{ isOpen ? 'Wait' : '' }}</template>` },
  ])('renders no loading view element for $title, and still counts as loading', ({ content }) => {
    mountList(content);
    expect(host()?.hasAttribute('data-loading')).toBe(true);
    expect(loadingView()).toBeNull();
    expect(indicator()).toBeNull();
  });

  it('follows a v-if inside the slot', async () => {
    mountList('<template #loading-view><em v-if="isOpen">Please wait</em></template>');
    expect(loadingView()).toBeNull();
    isOpen.value = true;
    await nextTask();
    expect(loadingView()?.textContent).toBe('Please wait');
    isOpen.value = false;
    await nextTask();
    expect(loadingView()).toBeNull();
    expect(host()?.hasAttribute('data-loading')).toBe(true);
  });

  it('shows the view after the kept rows on a reload, and removes it when the new rows are there', async () => {
    const next = defer<readonly string[]>();
    items.value = ['Berlin', 'Paris'];
    mountList('');
    await nextTask();
    expect(host()?.textContent).toBe('BerlinParis');
    expect(loadingView()).toBeNull();

    items.value = next.promise;
    await nextTask();
    expect(host()?.textContent).toBe('BerlinParisLoading…');
    expect(host()?.lastElementChild).toBe(loadingView());

    next.resolve(['Rome']);
    await nextTask();
    expect(host()?.textContent).toBe('Rome');
    expect(loadingView()).toBeNull();
  });
});
