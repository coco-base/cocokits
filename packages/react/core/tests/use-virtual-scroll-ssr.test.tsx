// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveVirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { useVirtualScroll } from '../src/index';

function List(): ReactElement {
  const list = useVirtualScroll({
    getScrollElement: () => null,
    getCount: () => 1000,
    itemSize: 20,
    overscan: 1,
    initialViewportSize: 100,
    getKeptIndexes: () => [500],
  });
  return (
    <div className="box">
      {list.renderedWindow.indexes.map((index) => (
        <p key={index}>{index}</p>
      ))}
    </div>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('useVirtualScroll on the server and the client', () => {
  it('renders the window of offset 0 and the kept index without a window', () => {
    const html = renderToString(<List />);
    const expected = resolveVirtualWindow({
      count: 1000,
      getItemSize: () => 20,
      scrollOffset: 0,
      viewportSize: 100,
      overscan: 1,
      getKeptIndexes: () => [500],
    }).indexes;
    expect(expected).toContain(500);
    expect(html).toBe(`<div class="box">${expected.map((index) => `<p>${String(index)}</p>`).join('')}</div>`);
  });

  for (const strict of [false, true]) {
    it(`hydrates the server markup with no warning${strict ? ' in StrictMode' : ''}`, async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const node = strict ? (
        <StrictMode>
          <List />
        </StrictMode>
      ) : (
        <List />
      );
      const container = document.createElement('div');
      container.innerHTML = renderToString(node);
      document.body.append(container);
      const before = container.innerHTML;
      await act(async () => {
        hydrateRoot(container, node);
        await Promise.resolve();
      });
      expect(container.innerHTML).toBe(before);
      expect(error).not.toHaveBeenCalled();
      container.remove();
    });
  }
});
