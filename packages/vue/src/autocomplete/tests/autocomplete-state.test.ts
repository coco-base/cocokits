// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autocompleteRoot, gone, input, mountView, nextTask, record, settle, stubOverlayBrowser } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete value and text from outside', () => {
  it('moves the text to the label of a value the parent sets, and tells nobody', async () => {
    const recorder = record();
    const value = ref<string | null>('Apple');
    mountView(() => [
      autocompleteRoot({ modelValue: value.value, ...recorder.props }, { input: { ...recorder.input } }),
    ]);
    expect(input().value).toBe('Apple');
    value.value = 'Cherry';
    await waitFor(() => {
      expect(input().value).toBe('Cherry');
    });
    value.value = null;
    await waitFor(() => {
      expect(input().value).toBe('');
    });
    expect(recorder.values).toEqual([]);
    expect(recorder.texts).toEqual([]);
  });

  it('follows the label function when the value changes from outside', async () => {
    const value = ref<string | null>('apple');
    mountView(() => [
      autocompleteRoot({ modelValue: value.value }, { input: { displayValue: (item: string) => item.toUpperCase() } }),
    ]);
    expect(input().value).toBe('APPLE');
    value.value = 'cherry';
    await waitFor(() => {
      expect(input().value).toBe('CHERRY');
    });
  });

  it('reports the value and the text that the user changes, and a v-model keeps both', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const value = ref<string | null>(null);
    const text = ref('');
    mountView(() => [
      autocompleteRoot(
        { modelValue: value.value, 'onUpdate:modelValue': (next: string | null) => (value.value = next) },
        {
          input: {
            modelValue: text.value,
            'onUpdate:modelValue': (next: string) => {
              text.value = next;
            },
          },
        },
      ),
    ]);
    await user.click(input());
    await user.keyboard('ch');
    expect(text.value).toBe('ch');
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    await gone();
    expect(value.value).toBe('Cherry');
    expect(text.value).toBe('Cherry');
    expect(input().value).toBe('Cherry');
  });

  it('controls the text through v-model: a text the parent does not accept stays out', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(() => [autocompleteRoot({}, { input: { modelValue: 'fixed' } })]);
    await user.click(input());
    await user.keyboard('x');
    await nextTask();
    expect(input().value).toBe('fixed');
  });

  it('keeps a bound value over the default value', () => {
    const form = defineComponent({
      setup: () => () => h('form', [autocompleteRoot({ modelValue: null, defaultValue: 'Apple', name: 'fruit' })]),
    });
    mountView(() => h(form));
    expect(input().value).toBe('');
  });

  it('opens and closes by v-model:open without reporting it back', async () => {
    const recorder = record();
    const open = ref(false);
    mountView(() => [autocompleteRoot({ open: open.value, ...recorder.props })]);
    expect(screen.queryByRole('listbox')).toBeNull();
    open.value = true;
    expect(await screen.findByRole('listbox')).toBeTruthy();
    open.value = false;
    await nextTick();
    await gone();
    await settle();
    expect(recorder.opens).toEqual([]);
  });
});
