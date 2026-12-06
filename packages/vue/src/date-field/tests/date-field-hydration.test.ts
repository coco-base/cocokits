// @vitest-environment jsdom
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { DateFieldRoot } from '../index';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const cases: readonly [string, () => VNode][] = [
  ['empty', () => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US' })],
  [
    'with a value',
    () => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US', name: 'd', defaultValue: '2026-12-05' }),
  ],
  ['de-DE', () => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'de-DE', defaultValue: '2026-12-05' })],
  ['fa-IR', () => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'fa-IR', defaultValue: '2026-12-05' })],
  ['required and empty', () => h(DateFieldRoot, { 'aria-label': 'Day', name: 'd', required: true })],
];
const inField = (): VNode =>
  h(
    FormField,
    { id: 'f' },
    { label: () => h(Label, null, () => 'Birthday'), default: () => h(DateFieldRoot, { defaultValue: '2026-12-05' }) },
  );

describe('DateField hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    const before = host.querySelector('.cck-date-field')?.outerHTML;
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(host.querySelector('.cck-date-field')?.outerHTML).toBe(before);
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
    expect(host.querySelector('.cck-date-field')?.getAttribute('aria-labelledby')).toBe('f-label');
  });
});
