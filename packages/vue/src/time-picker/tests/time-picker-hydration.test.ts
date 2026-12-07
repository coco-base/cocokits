// @vitest-environment jsdom
import { screen } from '@testing-library/vue';
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { TimePickerRoot } from '../index';
import { stubTopLayer } from './fixtures';

let app: App | undefined;

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const cases: readonly [string, () => VNode][] = [
  ['empty', () => h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US' })],
  [
    'en-US with a value',
    () => h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US', defaultValue: '2026-12-05T14:35' }),
  ],
  [
    'de-DE with seconds and a name',
    () => h(TimePickerRoot, { 'aria-label': 'Start', locale: 'de-DE', granularity: 'second', name: 't' }),
  ],
  ['fa-IR', () => h(TimePickerRoot, { 'aria-label': 'Start', locale: 'fa-IR', defaultValue: '2026-12-05T14:35' })],
  [
    'open at start',
    () => h(TimePickerRoot, { 'aria-label': 'Start', locale: 'en-US', defaultOpen: true, min: '09:00', max: '10:00' }),
  ],
];

describe('TimePicker hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    const picker = (): string | undefined => host.querySelector('.cck-time-picker')?.outerHTML;
    const before = picker();
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(before).toBeDefined();
    if (name === 'open at start') {
      expect((await screen.findByRole('listbox')).querySelectorAll('[role="option"]')).toHaveLength(3);
    } else {
      expect(picker()).toBe(before);
    }
  });
});
