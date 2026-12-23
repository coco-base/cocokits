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

interface HydrationCase {
  readonly name: string;
  readonly props: Record<string, unknown>;
  /** The number of options the list has after hydration, when the model starts open. */
  readonly options?: number;
}

const cases: readonly HydrationCase[] = [
  { name: 'empty', props: { locale: 'en-US' } },
  { name: 'en-US with a value', props: { locale: 'en-US', defaultValue: '2026-12-05T14:35' } },
  { name: 'de-DE with seconds and a name', props: { locale: 'de-DE', granularity: 'second', name: 't' } },
  { name: 'fa-IR', props: { locale: 'fa-IR', defaultValue: '2026-12-05T14:35' } },
  { name: 'open at start', props: { locale: 'en-US', defaultOpen: true, min: '09:00', max: '10:00' }, options: 3 },
];

describe('TimePicker hydration', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: $name', async ({ props, options }) => {
    const ui = (): VNode => h(TimePickerRoot, { 'aria-label': 'Start', ...props });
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
    if (options !== undefined) {
      expect((await screen.findByRole('listbox')).querySelectorAll('[role="option"]')).toHaveLength(options);
    } else {
      expect(picker()).toBe(before);
    }
  });
});
