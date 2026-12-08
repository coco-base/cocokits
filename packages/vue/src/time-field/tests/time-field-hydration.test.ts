// @vitest-environment jsdom
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { TimeFieldRoot } from '../index';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const cases: readonly [string, () => VNode][] = [
  ['empty 12-hour', () => h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'en-US' })],
  [
    'en-US with a value',
    () => h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'en-US', name: 't', defaultValue: '2026-12-05T14:35:00' }),
  ],
  ['de-DE seconds', () => h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'de-DE', granularity: 'second' })],
  ['fa-IR', () => h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'fa-IR', defaultValue: '2026-12-05T14:35:00' })],
];

describe('TimeField hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    const before = host.querySelector('.cck-time-field')?.outerHTML;
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(host.querySelector('.cck-time-field')?.outerHTML).toBe(before);
    expect(before).toBeDefined();
  });
});
