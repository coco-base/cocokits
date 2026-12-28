// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, type App, type VNode } from 'vue';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePickerRoot, DateRangePickerRoot } from '../index';
import { stubTopLayer } from './fixtures';

let app: App | undefined;

/** Mounts the control and gives the name warnings of the next frames. */
const warningsOf = async (ui: () => VNode): Promise<string[]> => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  app = createApp({ render: ui });
  app.mount(document.body.appendChild(document.createElement('div')));
  await new Promise((resolve) => setTimeout(resolve, 50));
  return warn.mock.calls.map((call) => String(call[0])).filter((text) => text.includes('no accessible name'));
};

beforeEach(stubTopLayer);
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the name warning of the date pickers', () => {
  it.each<[string, () => VNode]>([
    ['a Date picker with an aria-label', () => h(DatePickerRoot, { 'aria-label': 'Visit' })],
    [
      'a Date picker in a Form field with a Label',
      () => h(FormField, null, { label: () => h(Label, null, () => 'Visit'), default: () => h(DatePickerRoot) }),
    ],
    ['a Date range picker with an aria-label', () => h(DateRangePickerRoot, { 'aria-label': 'Trip' })],
  ])('does not come for %s', async (_name, ui) => {
    expect(await warningsOf(ui)).toEqual([]);
  });

  it.each<[string, () => VNode]>([
    ['Date picker', () => h(DatePickerRoot)],
    ['Date range picker', () => h(DateRangePickerRoot)],
  ])('comes once for a %s without a name', async (_name, ui) => {
    const warnings = await warningsOf(ui);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Put the picker in a FormField');
  });
});
