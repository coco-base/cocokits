// @vitest-environment node
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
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

const expected = resolveVirtualWindow({
  count: 1000,
  getItemSize: () => 20,
  scrollOffset: 0,
  viewportSize: 100,
  overscan: 1,
  getKeptIndexes: () => [500],
}).indexes;

describe('useVirtualScroll on the server', () => {
  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the window of offset 0 and the kept index', async () => {
    const html = await renderToString(createSSRApp(List));
    expect(expected).toContain(500);
    expect(html).toBe(`<div class="box">${expected.map((index) => `<p>${String(index)}</p>`).join('')}</div>`);
  });
});
