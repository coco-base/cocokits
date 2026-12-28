// @vitest-environment jsdom
import { createApp, nextTick, ref, type App, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { example, focusedDay, rangeExample } from './fixtures';

let app: App | undefined;
let host: HTMLElement;

beforeEach(() => {
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = '';
});

/** Mounts straight into an attached element; the test library moves its container after mounting. */
function mountAttached(ui: () => VNode): void {
  app = createApp(view(ui));
  app.mount(host);
}

describe.each([
  ['Calendar', example],
  ['Range calendar', rangeExample],
])('%s autoFocus', (_name, make) => {
  it('focuses the day with the tab stop after mount', () => {
    mountAttached(() => make({ autoFocus: true }));
    expect(focusedDay()).toBe('2026-12-06');
  });

  it('leaves the focus where it is without it', () => {
    mountAttached(() => make());
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves the focus where it is when it is set later', async () => {
    const autoFocus = ref(false);
    mountAttached(() => make({ autoFocus: autoFocus.value }));
    autoFocus.value = true;
    await nextTick();
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['month', '2026-12-01'],
    ['year', '2026-01-01'],
  ])('focuses the cell with the tab stop in the %s view', (defaultView, expected) => {
    mountAttached(() => make({ autoFocus: true, defaultView }));
    expect(focusedDay()).toBe(expected);
  });

  it('takes no focus when the calendar is disabled', () => {
    mountAttached(() => make({ autoFocus: true, disabled: true }));
    expect(document.activeElement).toBe(document.body);
  });

  it('reports no focused date', async () => {
    const onFocus = vi.fn();
    mountAttached(() => make({ autoFocus: true, 'onUpdate:focusedValue': onFocus }));
    await nextTick();
    expect(focusedDay()).toBe('2026-12-06');
    expect(onFocus).not.toHaveBeenCalled();
  });
});
