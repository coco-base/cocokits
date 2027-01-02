// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  autocompleteView,
  gone,
  input,
  mountView,
  must,
  nextTask,
  record,
  stubOverlayBrowser,
  type ViewOptions,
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

const submitHandler = (): ReturnType<typeof vi.fn<(event: Event) => void>> =>
  vi.fn((event: Event) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof submitHandler>, call = 0): FormData => {
  const form = handler.mock.calls[call]?.[0].target;
  if (!(form instanceof HTMLFormElement)) throw new Error('Expected a submit event of a form.');
  return new FormData(form);
};
const inForm =
  (
    handler: ReturnType<typeof submitHandler>,
    rootProps: Record<string, unknown>,
    options: ViewOptions = {},
  ): (() => VNode) =>
  () =>
    h('form', { onSubmit: handler }, autocompleteView(rootProps, options)());
const formOf = (container: Element): HTMLFormElement => must(container.querySelector('form'));

describe('Autocomplete native participation', () => {
  it('never gives the visible input a name, and submits the value under the name of a hidden input', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const handler = submitHandler();
    const { container } = mountView(inForm(handler, { name: 'fruit' }));
    expect(input().hasAttribute('name')).toBe(false);
    formOf(container).requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['']);
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    formOf(container).requestSubmit();
    expect(dataOf(handler, 1).getAll('fruit')).toEqual(['Cherry']);
  });

  it('submits one entry per value with multiple, and none while empty', () => {
    const handler = submitHandler();
    const filled = mountView(inForm(handler, { name: 'fruit', multiple: true, defaultValue: ['Apple', 'Cherry'] }));
    formOf(filled.container).requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['Apple', 'Cherry']);
    filled.unmount();
    const empty = mountView(inForm(handler, { name: 'fruit', multiple: true }));
    formOf(empty.container).requestSubmit();
    expect(dataOf(handler, 1).has('fruit')).toBe(false);
  });

  it('submits the typed text as the value', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const handler = submitHandler();
    const { container } = mountView(inForm(handler, { name: 'fruit' }));
    await user.click(input());
    await user.keyboard('Kiwi');
    formOf(container).requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['Kiwi']);
  });

  it('submits the form string of an object value', () => {
    const handler = submitHandler();
    const { container } = mountView(
      inForm(
        handler,
        {
          name: 'user',
          defaultValue: { id: 7, name: 'Ada' },
          itemToStringValue: (user: { id: number }) => String(user.id),
        },
        { input: { displayValue: (user: { name: string }) => user.name }, items: () => [] },
      ),
    );
    expect(input().value).toBe('Ada');
    formOf(container).requestSubmit();
    expect(dataOf(handler).getAll('user')).toEqual(['7']);
  });

  it('renders hidden inputs for a name or for required, and none otherwise', () => {
    const plain = mountView(autocompleteView());
    expect(plain.container.querySelectorAll('input')).toHaveLength(1);
    plain.unmount();
    const named = mountView(autocompleteView({ name: 'fruit', defaultValue: 'Apple' }));
    const hidden = named.container.querySelector<HTMLInputElement>('input[name="fruit"]');
    expect(hidden?.value).toBe('Apple');
    expect(hidden?.getAttribute('aria-hidden')).toBe('true');
    expect(hidden?.tabIndex).toBe(-1);
    named.unmount();
    const required = mountView(autocompleteView({ required: true }));
    expect(required.container.querySelectorAll('input')).toHaveLength(2);
    expect(required.container.querySelector<HTMLInputElement>('input[aria-hidden="true"]')?.required).toBe(true);
  });

  it('belongs to the form named by form', () => {
    const handler = submitHandler();
    const { container } = mountView(() => [
      h('form', { id: 'orders', onSubmit: handler }),
      ...autocompleteView({ name: 'fruit', form: 'orders', defaultValue: 'Apple' })(),
    ]);
    formOf(container).requestSubmit();
    expect(dataOf(handler).get('fruit')).toBe('Apple');
  });

  it('blocks the submit while required and empty, focuses the input, and passes once chosen', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const handler = submitHandler();
    const { container } = mountView(inForm(handler, { name: 'fruit', required: true }));
    const form = formOf(container);
    expect(form.checkValidity()).toBe(false);
    form.requestSubmit();
    expect(handler).not.toHaveBeenCalled();
    await nextTask();
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-required')).toBe('true');
    await waitFor(() => {
      expect(input().getAttribute('aria-describedby')).toBeTruthy();
    });
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Apple' }));
    await gone();
    expect(form.checkValidity()).toBe(true);
    form.requestSubmit();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('blocks the submit of a required multiple Autocomplete with no value', () => {
    const { container } = mountView(() =>
      h('form', autocompleteView({ name: 'fruit', required: true, multiple: true })()),
    );
    expect(formOf(container).checkValidity()).toBe(false);
  });

  it('does not submit a disabled Autocomplete, and a disabling fieldset disables the input', async () => {
    const handler = submitHandler();
    const { container } = mountView(() =>
      h('form', { onSubmit: handler }, [
        h('fieldset', { disabled: true }, autocompleteView({ name: 'fruit', defaultValue: 'Apple' })()),
      ]),
    );
    formOf(container).requestSubmit();
    expect(dataOf(handler).has('fruit')).toBe(false);
    await waitFor(() => {
      expect(input().hasAttribute('disabled')).toBe(true);
    });
  });

  it('restores the value and the text at mount on reset', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    const { container } = mountView(() =>
      h(
        'form',
        autocompleteView({ name: 'fruit', defaultValue: 'Apple', ...recorder.props }, { input: recorder.input })(),
      ),
    );
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    await gone();
    expect(input().value).toBe('Cherry');
    formOf(container).reset();
    await waitFor(() => {
      expect(input().value).toBe('Apple');
    });
    expect(recorder.values.at(-1)).toBe('Apple');
    expect(container.querySelector<HTMLInputElement>('input[name="fruit"]')?.value).toBe('Apple');
  });

  it.each([
    ['uncontrolled', {}],
    ['controlled', { modelValue: '' }],
  ])('empties a text that is no option on reset: %s', async (_name, props) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = mountView(() =>
      h('form', autocompleteView({ name: 'fruit', requireSelection: true, ...props })()),
    );
    await user.click(input());
    await user.keyboard('xyz');
    await user.tab();
    await gone();
    expect(input().value).toBe('xyz');
    formOf(container).reset();
    await waitFor(() => {
      expect(input().value).toBe('');
    });
  });

  it('empties a text that is no option when the app resets the form from code', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const touched = ref(false);
    mountView(() => autocompleteView({ requireSelection: true, modelValue: '', touched: touched.value })());
    await user.click(input());
    await user.keyboard('xyz');
    await user.tab();
    await gone();
    touched.value = true;
    await nextTick();
    expect(input().value).toBe('xyz');
    touched.value = false;
    await nextTick();
    expect(input().value).toBe('');
  });

  it('keeps a text that is no option when the app holds an empty text for no value', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const fruit = ref('Apple');
    mountView(() =>
      autocompleteView({
        requireSelection: true,
        modelValue: fruit.value,
        'onUpdate:modelValue': (value: string | null) => {
          fruit.value = value ?? '';
        },
      })(),
    );
    await user.click(input());
    await user.keyboard('x');
    await user.tab();
    await gone();
    expect(input().value).toBe('Applex');
  });

  it('leaves the error of a blocked submit when the app resets the form from code', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const touched = ref(true);
    const field = { requireSelection: true, required: true, name: 'fruit', modelValue: '' };
    mountView(() =>
      h('form', null, [
        autocompleteView({ ...field, touched: touched.value })(),
        h('button', { type: 'submit' }, 'Go'),
      ]),
    );
    await user.click(input());
    await user.keyboard('xyz');
    await user.click(screen.getByText('Go'));
    await waitFor(() => {
      expect(input().getAttribute('aria-invalid')).toBe('true');
    });
    await user.tab();
    await gone();
    touched.value = false;
    await nextTick();
    expect(input().value).toBe('');
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps the text while the user is in the field and touched becomes false', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const touched = ref(true);
    mountView(() => autocompleteView({ requireSelection: true, modelValue: '', touched: touched.value })());
    await user.click(input());
    await user.keyboard('xyz');
    touched.value = false;
    await nextTick();
    expect(input().value).toBe('xyz');
  });
});
