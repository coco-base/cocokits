// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { createSSRApp, nextTick, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { must } from '../../internal/tests/choice-helpers';
import { groupView, type GroupViewOptions } from './fixtures';

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (options: GroupViewOptions): App => createSSRApp({ render: groupView(options) });

async function hydrate(options: GroupViewOptions): Promise<{ container: HTMLElement; serverHtml: string }> {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = await renderToString(makeApp(options));
  const serverHtml = container.innerHTML;
  mounted = makeApp(options);
  mounted.mount(container);
  expect(error).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  return { container, serverHtml };
}

describe('ToggleGroup hydration', () => {
  it('hydrates the server markup without a mismatch, then sets the tab stop after mount', async () => {
    const { container, serverHtml } = await hydrate({ group: { defaultValue: 'center', name: 'align' } });
    const toggles = [...container.querySelectorAll<HTMLElement>('.cck-toggle')];
    expect(serverHtml.replace(/<input[^>]*>/g, '')).not.toContain('tabindex');
    await nextTick();
    expect(toggles.map((toggle) => toggle.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
    expect(toggles.map((toggle) => toggle.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(container.querySelectorAll('input')).toHaveLength(1);
  });

  it('works after hydration: a press and an arrow', async () => {
    const { container } = await hydrate({ group: { multiple: true } });
    await nextTick();
    const toggles = [...container.querySelectorAll<HTMLElement>('.cck-toggle')];
    await userEvent.click(must(toggles[1]));
    expect(toggles.map((toggle) => toggle.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    toggles[0]?.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggles[1]);
  });
});
