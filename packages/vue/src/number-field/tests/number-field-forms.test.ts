// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { mountView, pick } from '../../internal/tests/mount-helpers';
import { Label } from '../../label';
import { NumberFieldInput, NumberFieldRoot } from '../index';
import { bound, hiddenInputs, inField, input, nextTask, numberField, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const form = (): HTMLFormElement => pick(document.body, 'form') as HTMLFormElement;
const submitHandler = (): ReturnType<typeof vi.fn<(event: SubmitEvent) => void>> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const entry = (name: string): string | null => new FormData(form()).get(name) as string | null;

describe('NumberField in a FormField', () => {
  it('wires the label, the description and the facts to the input', async () => {
    mountView(() => inField({ required: true }, { defaultValue: 3 }));
    await nextTick();
    expect(input().id).toBe('f-control');
    expect(screen.getByText('Quantity', { selector: 'label' }).getAttribute('for')).toBe('f-control');
    expect(screen.getByRole('spinbutton', { name: /Quantity/ })).toBe(input());
    expect(input().getAttribute('aria-describedby')).toContain('f-hint-1');
    expect(input().getAttribute('aria-required')).toBe('true');
    expect(root().hasAttribute('data-required')).toBe(true);
    expect(screen.getByTestId('field').hasAttribute('data-filled')).toBe(true);
  });

  it('keeps an own id and lets the label follow it', async () => {
    mountView(() => inField({}, { id: 'mine' }));
    await nextTick();
    expect(input().id).toBe('mine');
    expect(screen.getByText('Quantity', { selector: 'label' }).getAttribute('for')).toBe('mine');
  });

  it('puts the hint and the error ids after the author ids', async () => {
    mountView(() =>
      h(
        FormField,
        { id: 'f', invalid: true, touched: true },
        {
          label: () => h(Label, null, () => 'Quantity'),
          default: () => h(NumberFieldRoot, null, () => h(NumberFieldInput, { ariaDescribedby: 'mine' })),
        },
      ),
    );
    await nextTick();
    expect(input().getAttribute('aria-describedby')?.split(' ')[0]).toBe('mine');
  });

  it('shows aria-invalid only after the field was touched', async () => {
    mountView(() => h('div', [inField({}, { invalid: true }), h('button', 'next')]));
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    await userEvent.click(input());
    await userEvent.tab();
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('treats an outside value beyond max as invalid before and after touch', async () => {
    mountView(() => h('div', [numberField({ modelValue: 20, max: 10, 'onUpdate:modelValue': () => undefined })]));
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    await userEvent.click(input());
    await userEvent.tab();
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('shows aria-invalid after a submit attempt', async () => {
    mountView(() => h('form', { onSubmit: submitHandler() }, [numberField({ invalid: true }), h('button', 'Go')]));
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    await userEvent.click(screen.getByText('Go'));
    await nextTask();
    expect(root().hasAttribute('data-submitted')).toBe(true);
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('focuses the input on a click on the input wrapper', async () => {
    mountView(() => inField());
    await nextTick();
    await userEvent.click(pick(document.body, '.cck-form-field__input-wrapper'));
    expect(document.activeElement).toBe(input());
  });

  it('gives the field disabled to the input and the buttons', async () => {
    mountView(() => inField({ disabled: true }, { defaultValue: 2 }));
    await nextTick();
    expect(input().disabled).toBe(true);
    expect(document.querySelector<HTMLButtonElement>('.cck-number-field__increment')?.disabled).toBe(true);
  });
});

describe('NumberField in a native form', () => {
  it('puts the raw number under the name and nothing from the input', () => {
    mountView(() =>
      h('form', [
        numberField({
          name: 'price',
          defaultValue: 1234.5,
          locale: 'en-US',
          formatOptions: { style: 'currency', currency: 'EUR' },
        }),
      ]),
    );
    expect(input().value).toBe('€1,234.50');
    expect(entry('price')).toBe('1234.5');
    expect(input().name).toBe('');
    expect(hiddenInputs()).toHaveLength(1);
    expect(hiddenInputs()[0]?.tabIndex).toBe(-1);
  });

  it('holds an empty string for null and renders no hidden input without name or required', () => {
    mountView(() => h('form', [numberField({ name: 'q' })]));
    expect(entry('q')).toBe('');
    cleanup();
    mountView(() => h('form', [numberField({ defaultValue: 1 })]));
    expect(hiddenInputs()).toHaveLength(0);
  });

  it('submits the number typed before Enter, in a form with a submit button', async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      seen.push((new FormData(event.target as HTMLFormElement).get('quantity') as string | null) ?? '');
    });
    const seen: string[] = [];
    mountView(() =>
      h('form', { onSubmit }, [numberField({ name: 'quantity' }), h('button', { type: 'submit' }, 'Go')]),
    );
    await userEvent.click(input());
    await userEvent.type(input(), '7{Enter}');
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(seen).toEqual(['7']);
  });

  it('blocks checkValidity while required and empty, and focuses the input on a blocked submit', async () => {
    const onSubmit = submitHandler();
    mountView(() =>
      h('form', { onSubmit }, [
        numberField({ name: 'quantity', required: true }),
        h('button', { type: 'submit' }, 'Go'),
      ]),
    );
    expect(form().checkValidity()).toBe(false);
    expect(input().getAttribute('aria-required')).toBe('true');
    await userEvent.click(screen.getByText('Go'));
    await nextTask();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input());
    expect(root().hasAttribute('data-invalid')).toBe(true);
    await userEvent.type(input(), '3{ArrowUp}');
    await nextTick();
    expect(form().checkValidity()).toBe(true);
  });

  it('renders the blocking input for required without a name', () => {
    mountView(() => h('form', [numberField({ required: true })]));
    expect(form().checkValidity()).toBe(false);
  });

  it('restores the mount value on a native reset and emits it', async () => {
    const onUpdate = vi.fn();
    const parent = bound(4);
    mountView(() =>
      h('form', [
        numberField({
          ...parent.props(),
          name: 'q',
          'onUpdate:modelValue': (v: number | null) => {
            parent.value.value = v;
            onUpdate(v);
          },
        }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '9');
    await userEvent.tab();
    expect(entry('q')).toBe('9');
    onUpdate.mockClear();
    await userEvent.click(screen.getByText('Reset'));
    await nextTask();
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(4);
    expect(input().value).toBe('4');
    expect(entry('q')).toBe('4');
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it('restores an unchanged mount value to the text after a reset of typed text', async () => {
    mountView(() => h('form', [numberField({ defaultValue: 4 }), h('button', { type: 'reset' }, 'Reset')]));
    await userEvent.type(input(), '5');
    await userEvent.click(screen.getByText('Reset'));
    await nextTask();
    expect(input().value).toBe('4');
  });

  it('works without a name for reset and a disabling fieldset', async () => {
    mountView(() => h('form', [h('fieldset', { disabled: true }, [numberField({ defaultValue: 1 })])]));
    await nextTask();
    expect(input().disabled).toBe(true);
    expect(document.querySelector<HTMLButtonElement>('.cck-number-field__increment')?.disabled).toBe(true);
  });

  it('belongs to the form of the form attribute, with and without a name', async () => {
    const onSubmit = submitHandler();
    mountView(() =>
      h('div', [
        h('form', { id: 'other', onSubmit }, [
          h('button', { type: 'submit' }, 'Go'),
          h('button', { type: 'reset' }, 'Reset'),
        ]),
        numberField({ form: 'other', name: 'q', defaultValue: 2 }),
      ]),
    );
    expect(input().form).toBe(form());
    expect(entry('q')).toBe('2');
    await userEvent.click(screen.getByText('Go'));
    await nextTask();
    expect(root().hasAttribute('data-submitted')).toBe(true);
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '8');
    await userEvent.tab();
    await userEvent.click(screen.getByText('Reset'));
    await nextTask();
    expect(input().value).toBe('2');
  });
});

describe('NumberField reset() in the submit handler', () => {
  it('leaves no data-submitted', async () => {
    const handle = ref<{ reset(): void } | null>(null);
    const onSubmit = (event: Event): void => {
      event.preventDefault();
      handle.value?.reset();
    };
    mountView(() => h('form', { onSubmit }, [numberField({ ref: handle, name: 'q', defaultValue: 2 })]));
    for (const submit of ['first', 'second']) {
      form().requestSubmit();
      await nextTick();
      expect(root().hasAttribute('data-submitted'), submit).toBe(false);
    }
  });
});
