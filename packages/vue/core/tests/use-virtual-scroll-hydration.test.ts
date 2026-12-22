// @vitest-environment jsdom
import { createSSRApp, defineComponent, h, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it, vi } from 'vitest';
import { resolveVirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll } from '../src/index';

const List = defineComponent({
  setup() {
    const list = useVirtualScroll({
      getScrollElement: () => null,
      getCount: () => 1000,
      itemSize: 20,
      overscan: 1,
      initialViewportSize: 100,
      getKeptIndexes: () => [500],
    });
    return () =>
      h(
        'div',
        { class: 'box' },
        list.renderedWindow.value.indexes.map((index) => h('p', String(index))),
      );
  },
});

describe('useVirtualScroll hydration', () => {
  it('hydrates the server markup with no warning and keeps it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.createElement('div');
    container.innerHTML = await renderToString(createSSRApp(List));
    document.body.append(container);
    const before = container.innerHTML;
    const app = createSSRApp(List);
    app.mount(container);
    await nextTick();
    expect(container.innerHTML).toBe(before);
    expect(container.querySelectorAll('p')).toHaveLength(
      resolveVirtualWindow({
        count: 1000,
        getItemSize: () => 20,
        scrollOffset: 0,
        viewportSize: 100,
        overscan: 1,
        getKeptIndexes: () => [500],
      }).indexes.length,
    );
    expect(warn).not.toHaveBeenCalled();
    app.unmount();
    container.remove();
    warn.mockRestore();
  });
});
