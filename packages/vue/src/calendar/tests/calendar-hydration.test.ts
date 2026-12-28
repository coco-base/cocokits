// @vitest-environment jsdom
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { CalendarRoot, RangeCalendarRoot } from '../index';

const root = (props: Record<string, unknown>): VNode =>
  h(CalendarRoot, { 'aria-label': 'Date', defaultFocusedValue: '2026-12-06', ...props });

const cases: readonly { readonly name: string; readonly ui: () => VNode }[] = [
  { name: 'a start date', ui: () => root({}) },
  { name: 'a value', ui: () => root({ defaultValue: new Date(2026, 11, 9) }) },
  { name: 'two months', ui: () => root({ numberOfMonths: 2 }) },
  { name: 'the year view', ui: () => root({ defaultView: 'year' }) },
  {
    name: 'a range',
    ui: () => h(RangeCalendarRoot, { 'aria-label': 'Trip', defaultValue: { start: '2026-12-08', end: '2026-12-10' } }),
  },
  { name: 'a Persian calendar', ui: () => root({ locale: 'fa-IR' }) },
  { name: 'disabled', ui: () => root({ disabled: true }) },
];

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Calendar hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: $name', async ({ ui }) => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(ui)));
    const before = host.innerHTML;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    app = createSSRApp(view(ui));
    app.mount(host);
    await nextTick();
    expect(error.mock.calls).toEqual([]);
    expect(warn.mock.calls).toEqual([]);
    expect(host.querySelector('.cck-calendar')).not.toBeNull();
    // The server marks no day as today; the client does after mount and nothing else changes.
    expect(host.innerHTML.replaceAll(' data-today=""', '').replaceAll(' aria-current="date"', '')).toBe(before);
  });

  it('marks today after mount', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 6));
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = await renderToString(createSSRApp(view(() => root({}))));
    expect(host.querySelectorAll('[data-today]')).toHaveLength(0);
    app = createSSRApp(view(() => root({})));
    app.mount(host);
    await nextTick();
    expect(host.querySelectorAll('[data-today]')).toHaveLength(1);
    expect(host.querySelector('[data-today]')?.getAttribute('aria-current')).toBe('date');
  });
});
