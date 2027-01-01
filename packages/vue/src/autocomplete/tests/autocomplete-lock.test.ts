// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChipList } from '../../chip-list';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { blurToPage } from '../../internal/tests/lose-focus';
import { AutocompleteContent } from '../index';
import {
  autocompleteRoot,
  fruits,
  input,
  mountView,
  must,
  ObjectRoot,
  record,
  settle,
  stubOverlayBrowser,
} from './fixtures';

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

const list = (): HTMLElement | null => screen.queryByRole('listbox');
const setup = (): ReturnType<typeof userEvent.setup> => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

interface KeepRow {
  readonly multiple: boolean;
  readonly requireSelection: boolean;
  readonly fieldset: boolean;
}

const keepRows: readonly KeepRow[] = [false, true].flatMap((multiple) =>
  [false, true].flatMap((requireSelection) =>
    [false, true].map((fieldset) => ({ multiple, requireSelection, fieldset })),
  ),
);

describe('a close by a lock', () => {
  it.each(keepRows)('keeps the typed text and the chosen options: %o', async ({ fieldset, ...config }) => {
    const user = setup();
    const { values, opens, texts, props, input: onText } = record();
    const locked = ref(false);
    const defaultValue = config.multiple ? ['Cherry'] : 'Cherry';
    mountView(() =>
      h('form', null, [
        h('fieldset', { disabled: fieldset && locked.value }, [
          autocompleteRoot(
            { ...config, ...props, defaultValue, name: 'fruit', disabled: !fieldset && locked.value },
            { input: onText },
          ),
        ]),
      ]),
    );
    await user.click(input());
    await user.clear(input());
    // The text names an option, which a leave by the user would choose.
    await user.type(input(), 'Apple');
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(list()).not.toBeNull();
    for (const reports of [values, opens, texts]) reports.length = 0;
    locked.value = true;
    await settle();
    expect(list()).toBeNull();
    blurToPage();
    await settle();
    locked.value = false;
    await settle();
    expect(list()).toBeNull();
    expect(input().value).toBe('Apple');
    expect(opens).toEqual([false]);
    expect(values).toEqual([]);
    expect(texts).toEqual([]);
  });

  it('keeps the typed text when the blur comes before the Root knows that its fieldset is disabled', async () => {
    const user = setup();
    const { values, opens, texts, props, input: onText } = record();
    mountView(() => h('fieldset', null, [autocompleteRoot({ multiple: true, ...props }, { input: onText })]));
    await user.type(input(), 'Apple');
    await user.keyboard('{ArrowDown}');
    await settle();
    for (const reports of [values, opens, texts]) reports.length = 0;
    must(input().closest('fieldset')).disabled = true;
    blurToPage();
    await settle();
    expect(list()).toBeNull();
    expect(input().value).toBe('Apple');
    expect(opens).toEqual([false]);
    expect(values).toEqual([]);
    expect(texts).toEqual([]);
  });
});

it('follows the lock of a Chip list in a FormField with a hint, without a Vue warning', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const user = setup();
  const readonly = ref(false);
  mountView(() =>
    h(ObjectRoot, null, () => [
      h(
        FormField,
        { readonly: readonly.value },
        {
          default: () => h(ChipList, { 'aria-label': 'Fruit' }),
          hint: () => h(Hint, null, () => (readonly.value ? 'Locked' : 'Pick a fruit')),
        },
      ),
      h(AutocompleteContent, null, fruits),
    ]),
  );
  await user.click(input());
  await settle();
  expect(list()).not.toBeNull();
  readonly.value = true;
  await settle();
  expect(list()).toBeNull();
  readonly.value = false;
  await settle();
  expect(list()).toBeNull();
  expect(warn).not.toHaveBeenCalled();
});
