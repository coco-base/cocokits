// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { providePaginatorConfig } from '../index';
import { example, full, mountView, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const status = (): string => screen.getByRole('status').textContent;

describe('Paginator in a form', () => {
  it('keeps the picked size, in the Select too, and emits nothing when the form resets', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    mountView(() =>
      h('form', [
        example({
          defaultPageIndex: 3,
          'onUpdate:pageSize': (size: number) => calls.push(`size:${String(size)}`),
          'onUpdate:pageIndex': (page: number) => calls.push(`page:${String(page)}`),
        }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    calls.length = 0;
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(calls).toEqual([]);
    expect(status()).toBe('26–50 of 237');
    expect(screen.getByRole('combobox').textContent.trim()).toBe('25');
  });
});

describe('Paginator with a bound page size', () => {
  it('shows the size in the Select when the parent answers a pick with the size shown before it', async () => {
    const user = userEvent.setup();
    const size = ref(10);
    const reports: number[] = [];
    mountView(() =>
      example({
        pageSize: size.value,
        'onUpdate:pageSize': (next: number) => {
          reports.push(next);
          // The pick of 25 is not stored.
          if (next === 50) size.value = 25;
        },
      }),
    );
    for (const name of ['25', '50']) {
      await user.click(screen.getByRole('combobox'));
      await user.click(await screen.findByRole('option', { name }));
    }
    expect(reports).toEqual([25, 50]);
    expect(status()).toBe('1–25 of 237');
    expect(screen.getByRole('combobox').textContent.trim()).toBe('25');
  });
});

describe('Paginator page size without a given size', () => {
  it('follows the options until the user picks a size, and emits nothing for it', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const options = ref<readonly number[]>();
    mountView(() => full({ length: 500, pageSizeOptions: options.value, 'onUpdate:pageSize': onUpdate }));
    expect(status()).toBe('1–50 of 500');
    options.value = [10, 25];
    await nextTick();
    expect(status()).toBe('1–10 of 500');
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['10', '25']);
    await user.click(screen.getByRole('option', { name: '25' }));
    options.value = [5, 25];
    await nextTick();
    expect(status()).toBe('1–25 of 500');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it.each([
    { name: 'follows the pageSize of the config', start: undefined, text: '1–30 of 500' },
    { name: 'keeps a defaultPageSize over the config', start: 40, text: '1–40 of 500' },
  ])('$name', async ({ start, text }) => {
    const size = ref(20);
    const Host = defineComponent({
      setup() {
        providePaginatorConfig(() => ({ pageSize: size.value }));
        return () => full({ length: 500, defaultPageSize: start });
      },
    });
    mountView(() => h(Host));
    size.value = 30;
    await nextTick();
    expect(status()).toBe(text);
  });
});
