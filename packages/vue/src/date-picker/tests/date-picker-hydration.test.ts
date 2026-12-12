// @vitest-environment jsdom
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { DatePickerRoot, DateRangePickerRoot } from '../index';
import { content, settle, stubTopLayer } from './fixtures';

let app: App | undefined;

beforeEach(stubTopLayer);
afterEach(() => {
  app?.unmount();
  vi.unstubAllGlobals();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const cases: readonly [string, () => VNode][] = [
  ['empty', () => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US' })],
  [
    'with a value and a name',
    () => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US', name: 'v', defaultValue: '2026-12-05' }),
  ],
  [
    'minView month',
    () => h(DatePickerRoot, { 'aria-label': 'Expiry', locale: 'en-US', minView: 'month', defaultValue: '2026-12-05' }),
  ],
  [
    'minView year',
    () => h(DatePickerRoot, { 'aria-label': 'Grad', locale: 'en-US', minView: 'year', defaultValue: '2026-12-05' }),
  ],
  ['de-DE', () => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'de-DE', defaultValue: '2026-12-05' })],
  [
    'range',
    () =>
      h(DateRangePickerRoot, {
        'aria-label': 'Trip',
        locale: 'en-US',
        defaultValue: { start: '2026-12-05', end: '2026-12-12' },
        startName: 'a',
        endName: 'b',
      }),
  ],
  ['required and empty', () => h(DatePickerRoot, { 'aria-label': 'Visit', name: 'v', required: true })],
];
const inField = (): VNode =>
  h(
    FormField,
    { id: 'f' },
    {
      label: () => h(Label, null, () => 'Visit'),
      default: () => h(DatePickerRoot, { defaultValue: '2026-12-05' }),
    },
  );

describe('DatePicker hydration', () => {
  it('hydrates a picker that starts open without a mismatch, and mounts the popup after it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ui = (): VNode => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US', defaultOpen: true });
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    expect(host.innerHTML).not.toContain('cck-date-picker__content');
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    await settle();
    expect(error).not.toHaveBeenCalled();
    // The engine's development warning about the unnamed field of a Date picker is the only one allowed.
    expect(warn.mock.calls.filter((call) => !String(call[0]).includes('accessible name'))).toEqual([]);
    expect(content()).not.toBeNull();
  });

  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    const before = host.querySelector('.cck-date-picker')?.outerHTML;
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(host.querySelector('.cck-date-picker')?.outerHTML).toBe(before);
    expect(before).toBeDefined();
  });

  it('hydrates in a FormField and names the group by the Label once it has mounted', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(inField)));
    app = createSSRApp(view(inField));
    app.mount(host);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(host.querySelector('.cck-date-picker')?.getAttribute('aria-labelledby')).toBe('f-label');
  });
});
