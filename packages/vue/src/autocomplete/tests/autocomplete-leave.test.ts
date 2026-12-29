// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, shallowRef } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AutocompleteContent, AutocompleteInput } from '../index';
import { fruits, mountView, ObjectRoot, settle, stubOverlayBrowser } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([true, false])(
  'bound %s: tells one text and one close when the value handler moves the focus',
  async (bound) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const log: string[] = [];
    const own = shallowRef<Record<string, unknown>>({ modelValue: 'Cherry', inputValue: 'Cherry', open: false });
    const input = (): HTMLInputElement => screen.getByRole('combobox', { name: 'Fruit' });
    const listen = (name: string, label: string) => ({
      [`onUpdate:${name}`]: (next: unknown) => {
        log.push(`${label} ${String(next)}`);
        own.value = { ...own.value, [name]: next };
        if (label === 'value') input().blur();
      },
    });
    mountView(() =>
      h(
        ObjectRoot,
        {
          ...(bound ? { modelValue: own.value.modelValue, open: own.value.open } : { defaultValue: 'Cherry' }),
          ...listen('modelValue', 'value'),
          ...listen('open', 'open'),
        },
        () => [
          h(AutocompleteInput, {
            'aria-label': 'Fruit',
            ...(bound ? { modelValue: own.value.inputValue as string } : {}),
            'onUpdate:modelValue': (next: string) => {
              log.push(`text ${next}`);
              own.value = { ...own.value, inputValue: next };
            },
          }),
          h(AutocompleteContent, null, fruits),
        ],
      ),
    );
    await user.click(input());
    await settle();
    log.length = 0;
    await user.click(screen.getByRole('option', { name: 'Apple' }));
    await settle();
    expect(log).toEqual(['value Apple', 'text Apple', 'open false']);
    expect(input().value).toBe('Apple');
  },
);
