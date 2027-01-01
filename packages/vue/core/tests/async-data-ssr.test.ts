// @vitest-environment node
import { createSSRApp, defineComponent, h, ref, type PropType } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncData, useLoadingAnnouncer } from '../src/index';

type Items = readonly string[] | Promise<readonly string[]>;

const City = defineComponent({
  props: { items: { type: null as unknown as PropType<Items>, required: true } },
  setup(props) {
    const element = ref<HTMLInputElement | null>(null);
    const { data, loading } = useAsyncData<readonly string[]>({ getInput: () => props.items });
    const described = useLoadingAnnouncer({
      getElement: () => element.value,
      getLoading: () => loading.value,
      descriptionId: 'city-loading',
      getDescription: () => 'Loading…',
      getAnnouncement: (name) => `${name}: loading`,
    });
    return () =>
      h('label', [
        'City',
        h('input', {
          ref: element,
          placeholder: data.value?.join(),
          'aria-busy': loading.value ? 'true' : undefined,
          'aria-describedby': described.value ? 'city-loading' : undefined,
        }),
      ]);
  },
});

const render = (items: Items): Promise<string> => renderToString(createSSRApp(City, { items }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the data loading composables on the server', () => {
  it('have no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('render a Promise as loading, follow nothing, and create no description, region or timer', async () => {
    const items = Promise.resolve(['Berlin']);
    const then = vi.spyOn(items, 'then');
    expect(await render(items)).toBe('<label>City<input aria-busy="true"></label>');
    expect(then).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('render a value at once', async () => {
    expect(await render(['Berlin'])).toBe('<label>City<input placeholder="Berlin"></label>');
  });
});
