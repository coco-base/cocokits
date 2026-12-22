// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { createSSRApp, h, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autocompleteRoot, must, settle, stubOverlayBrowser, type ViewOptions } from './fixtures';

let mounted: App | undefined;
beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function makeApp(props: Record<string, unknown>, options: ViewOptions = {}): App {
  return createSSRApp({ render: () => h('div', [autocompleteRoot(props, { clear: true, ...options })]) });
}

async function hydrate(
  props: Record<string, unknown>,
  options: ViewOptions = {},
): Promise<{ container: HTMLElement; serverHtml: string }> {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = await renderToString(makeApp(props, options));
  const serverHtml = container.innerHTML;
  mounted = makeApp(props, options);
  mounted.mount(container);
  expect(container.innerHTML).toBe(serverHtml);
  expect(error).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  return { container, serverHtml };
}

describe('Autocomplete server render', () => {
  it('renders the closed input with the text of the value, the clear part and the hidden input, and no list', async () => {
    const html = await renderToString(makeApp({ name: 'fruit', modelValue: 'Cherry' }));
    expect(html).toContain('cck-autocomplete__input');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-state="closed"');
    expect(html).toMatch(/<input[^>]*class="cck-autocomplete__input"[^>]*value="Cherry"/);
    expect(html).toContain('cck-autocomplete__clear');
    expect(html).toMatch(/<input[^>]*name="fruit"[^>]*value="Cherry"/);
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="option"');
  });

  it('renders the label of the value from the label function, and the clear part hidden while empty', async () => {
    const labelled = await renderToString(
      makeApp({ modelValue: 'cherry' }, { input: { displayValue: (value: string) => value.toUpperCase() } }),
    );
    expect(labelled).toMatch(/<input[^>]*class="cck-autocomplete__input"[^>]*value="CHERRY"/);
    const empty = await renderToString(makeApp({}));
    expect(empty).toMatch(/<button[^>]*class="cck-autocomplete__clear"[^>]*hidden/);
  });

  it('renders no list for an Autocomplete that starts open', async () => {
    const html = await renderToString(makeApp({ defaultOpen: true }));
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="listbox"');
  });
});

describe('Autocomplete hydration', () => {
  it('hydrates a closed Autocomplete without a mismatch, and it opens afterwards', async () => {
    const { container } = await hydrate({ name: 'fruit', modelValue: 'Cherry' });
    await userEvent.click(must(container.querySelector('input.cck-autocomplete__input')));
    await settle();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('hydrates an Autocomplete that starts open and mounts its list after hydration', async () => {
    const { container } = await hydrate({ defaultOpen: true });
    await settle();
    const list = document.querySelector('[role="listbox"]');
    expect(list).not.toBeNull();
    expect(container.contains(list)).toBe(false);
    expect(container.querySelector('input')?.getAttribute('aria-controls')).toBe(list?.id);
  });
});
