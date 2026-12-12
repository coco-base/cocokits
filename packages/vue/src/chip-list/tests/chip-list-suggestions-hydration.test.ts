// @vitest-environment jsdom
import { createSSRApp, h, nextTick, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteContent, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { view } from '../../internal/tests/mount-helpers';
import { ChipList } from '../index';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const around = (list: () => VNode): VNode =>
  h(AutocompleteRoot as never, null, () => [
    list(),
    h(AutocompleteContent, null, () => h(AutocompleteItem as never, { value: 'Apple' }, () => 'Apple')),
  ]);

const cases: readonly [string, () => VNode][] = [
  ['empty', () => around(() => h(ChipList, { 'aria-label': 'Fruits' }))],
  [
    'with chips and a name',
    () => around(() => h(ChipList, { 'aria-label': 'Fruits', name: 't', defaultValue: ['Apple', 'Pear'] })),
  ],
  [
    'required and disabled',
    () => around(() => h(ChipList, { 'aria-label': 'Fruits', required: true, disabled: true })),
  ],
  [
    'in a field',
    () =>
      around(() =>
        h(
          FormField,
          { id: 'f' },
          { label: () => h(Label, null, () => 'Fruits'), default: () => h(ChipList, { defaultValue: ['Apple'] }) },
        ),
      ),
  ],
];

describe('Chip list with suggestions, hydration (23)', () => {
  it.each(cases)('hydrates the server HTML without a mismatch: %s', async (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(createSSRApp(view(ui)));
    const list = (): string | undefined => container.querySelector('.cck-chip-list')?.outerHTML;
    const before = list();
    app = createSSRApp(view(ui));
    app.mount(container);
    await nextTick();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(list()).toBe(before);
    expect(before).toBeDefined();
  });
});
