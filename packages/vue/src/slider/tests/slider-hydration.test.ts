// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { createSSRApp, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { one, pair } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Slider hydration', () => {
  it.each([
    ['one thumb', () => one({ defaultValue: 25 })],
    ['a range', () => pair()],
  ])('hydrates %s without a mismatch and leaves the markup unchanged', async (_name, view: () => VNode) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(createSSRApp({ render: view }));
    const serverHtml = container.innerHTML;
    createSSRApp({ render: view }).mount(container);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
  });
});
