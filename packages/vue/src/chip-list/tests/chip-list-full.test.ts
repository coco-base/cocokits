// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/vue';
import { createSSRApp, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { ChipList } from '../index';
import { bound, box, chipTexts, field, list, listRoot, nextTask } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const removeOf = (text: string): HTMLElement => screen.getByRole('button', { name: `Remove ${text}` });
const noTextBox = (): void => {
  expect(document.querySelector('.cck-chip-list__input')).toBeNull();
};
const after = (): HTMLElement => screen.getByRole('button', { name: 'after' });
/** A bound list with a button after it. */
const mountBound = (initial: string[], props: Record<string, unknown>): void => {
  const model = bound(initial);
  mountView(() => h('div', [list({ ...props, ...model.props() }), h('button', { type: 'button' }, 'after')]));
};

describe('ChipList: the chip that fills the list', () => {
  it.each([
    ['Enter', 'b{Enter}'],
    ['the delimiter', 'b,'],
  ])('takes the text box away and keeps the focus in the list, added by %s', async (_name, keys) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountBound(['a'], { max: 2, delimiter: ',', onBlur });
    await user.type(box(), keys);
    expect(chipTexts()).toEqual(['a', 'b']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
    await nextTask();
    expect(onBlur).not.toHaveBeenCalled();
    expect(listRoot().hasAttribute('data-focused')).toBe(true);
    expect(listRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('ends the visit once when the focus then leaves', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountBound([], { max: 1, onBlur });
    await user.type(box(), 'a{Enter}');
    await user.click(after());
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(listRoot().hasAttribute('data-touched')).toBe(true);
    expect(listRoot().hasAttribute('data-focused')).toBe(false);
  });

  it('does not take a focus that is somewhere else', async () => {
    const value = ref<string[]>([]);
    mountView(() => h('div', [list({ max: 1, modelValue: value.value }), h('button', { type: 'button' }, 'after')]));
    after().focus();
    value.value = ['a'];
    await nextTick();
    noTextBox();
    expect(document.activeElement).toBe(after());
  });
});

describe('ChipList: a full list gets room again', () => {
  it('by Backspace, twice, from the list to the text box', async () => {
    const user = userEvent.setup();
    mountBound([], { max: 1 });
    await user.type(box(), 'a{Enter}');
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(removeOf('a'));
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual([]);
    expect(document.activeElement).toBe(box());
    await user.keyboard('b{Enter}');
    expect(chipTexts()).toEqual(['b']);
  });

  it.each([
    ['a press', (user: ReturnType<typeof userEvent.setup>) => user.click(removeOf('b'))],
    [
      'Enter on the remove button',
      async (user: ReturnType<typeof userEvent.setup>) => {
        removeOf('b').focus();
        await user.keyboard('{Enter}');
      },
    ],
  ])('by %s, with the focus in the text box', async (_name, remove) => {
    const user = userEvent.setup();
    mountBound(['a', 'b'], { max: 2 });
    await remove(user);
    expect(chipTexts()).toEqual(['a']);
    expect(document.activeElement).toBe(box());
    expect(listRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('and shows the text that was typed after the delimiter', async () => {
    const user = userEvent.setup();
    mountBound([], { max: 1, delimiter: ',' });
    box().value = 'a,b';
    await fireEvent(box(), new InputEvent('input', { inputType: 'insertText', data: ',', bubbles: true }));
    noTextBox();
    await user.click(removeOf('a'));
    expect(box().value).toBe('b');
  });

  it('keeps the focus in a list that is still full', async () => {
    const user = userEvent.setup();
    mountBound(['a', 'b'], { max: 1 });
    await user.click(removeOf('b'));
    expect(chipTexts()).toEqual(['a']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
  });
});

describe('ChipList: a full list in a form', () => {
  it('is a group named by the Label, which points at the text box again later', async () => {
    const user = userEvent.setup();
    mountView(() => field({}, { max: 1, defaultValue: ['a'] }));
    const label = screen.getByText('Toppings');
    await nextTick();
    expect(screen.getByRole('group', { name: 'Toppings' })).toBe(listRoot());
    expect(label.getAttribute('for')).toBeNull();
    await user.click(removeOf('a'));
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Toppings' })).toBe(box());
    expect(label.getAttribute('for')).toBe(box().id);
  });

  it('follows the submit, the fieldset and the reset, also when it starts full', async () => {
    const disabled = ref(false);
    mountView(() =>
      h('form', { 'data-testid': 'form' }, [
        h('fieldset', { disabled: disabled.value }, [list({ name: 't', max: 1, defaultValue: ['a'] })]),
      ]),
    );
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(new FormData(form).getAll('t')).toEqual(['a']);
    await fireEvent.submit(form);
    expect(listRoot().hasAttribute('data-submitted')).toBe(true);
    disabled.value = true;
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(true);
    });
    disabled.value = false;
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(false);
    });
    await userEvent.setup().click(removeOf('a'));
    expect(chipTexts()).toEqual([]);
    form.reset();
    await waitFor(() => {
      expect(chipTexts()).toEqual(['a']);
    });
    noTextBox();
  });

  it('renders no text box on the server', async () => {
    const app = createSSRApp({ render: () => h(ChipList, { 'aria-label': 'Tags', max: 1, defaultValue: ['a'] }) });
    const html = await renderToString(app);
    expect(html).not.toContain('cck-chip-list__input');
    expect(html).toContain('role="group"');
  });

  it('warns once when nothing names a list that starts full', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mountView(() => h(ChipList, { max: 1, defaultValue: ['a'] }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('has no accessible name');
  });
});
