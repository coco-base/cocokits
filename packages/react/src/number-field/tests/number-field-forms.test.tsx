// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type SyntheticEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Field, group, hiddenInputs, must, nextTask, spin } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const submitHandler = (): ReturnType<typeof vi.fn<(event: SyntheticEvent<HTMLFormElement>) => void>> =>
  vi.fn((event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof submitHandler>, call = 0): FormData => {
  const form = handler.mock.calls[call]?.[0].target;
  if (!(form instanceof HTMLFormElement)) throw new Error('Expected a submit event of a form.');
  return new FormData(form);
};

describe('NumberField hidden input and submit', () => {
  it('sends the raw number under the name and nothing from the visible input', () => {
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Field name="price" defaultValue={1234.5} formatOptions={{ style: 'currency', currency: 'EUR' }} />
      </form>,
    );
    expect(spin().value).toBe('€1,234.50');
    must(container.querySelector('form')).requestSubmit();
    const data = dataOf(handler);
    expect(data.get('price')).toBe('1234.5');
    expect([...data.keys()]).toEqual(['price']);
  });

  it('sends an empty text for null', () => {
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Field name="price" />
      </form>,
    );
    must(container.querySelector('form')).requestSubmit();
    expect(dataOf(handler).get('price')).toBe('');
  });

  it('renders the hidden input as a clipped text input with no class and no tab stop', () => {
    render(<Field name="q" defaultValue={2} />);
    const [input] = hiddenInputs() as [HTMLInputElement];
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.hasAttribute('class')).toBe(false);
    expect(input.value).toBe('2');
  });

  it('renders no hidden input without a name or required, and one while required', () => {
    const { unmount } = render(<Field defaultValue={2} />);
    expect(hiddenInputs()).toHaveLength(0);
    unmount();
    render(<Field defaultValue={2} required />);
    expect(hiddenInputs()).toHaveLength(1);
  });

  it('submits the number typed before Enter in a form that has a submit button', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    render(
      <StrictMode>
        <form onSubmit={handler}>
          <Field name="quantity" />
          <button type="submit">Send</button>
        </form>
      </StrictMode>,
    );
    await user.type(spin(), '7{Enter}');
    expect(handler).toHaveBeenCalledTimes(1);
    expect(dataOf(handler).get('quantity')).toBe('7');
  });

  it('sends the number to the form named by the form prop, with and without a name', () => {
    const handler = submitHandler();
    render(
      <>
        <form id="other" onSubmit={handler} />
        <Field name="q" form="other" defaultValue={3} />
      </>,
    );
    expect(spin().form).toBe(document.getElementById('other'));
    must(document.querySelector<HTMLFormElement>('#other')).requestSubmit();
    expect(dataOf(handler).get('q')).toBe('3');
  });

  it('gives a field outside its form the owner form, reset and submit tracking, with no name', async () => {
    const user = userEvent.setup();
    render(
      <>
        <form id="other" onSubmit={submitHandler()}>
          <button type="submit">Send</button>
          <button type="reset">Reset</button>
        </form>
        <Field form="other" defaultValue={3} />
      </>,
    );
    expect(spin().form).toBe(document.getElementById('other'));
    await user.type(spin(), '9');
    await user.tab();
    await user.click(screen.getByText('Send'));
    expect(group().hasAttribute('data-submitted')).toBe(true);
    await user.click(screen.getByText('Reset'));
    await act(nextTask);
    expect(spin().value).toBe('3');
  });
});

describe('NumberField required', () => {
  it('blocks a submit while empty and focuses the visible input', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Field name="q" required />
        <button type="submit">Send</button>
      </form>,
    );
    const form = must(container.querySelector('form'));
    expect(form.checkValidity()).toBe(false);
    expect(spin().hasAttribute('required')).toBe(false);
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(spin());
    });
    expect(group().hasAttribute('data-invalid')).toBe(true);
    await user.type(spin(), '4{Enter}');
    expect(form.checkValidity()).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('requires with no name too', () => {
    const { container } = render(
      <form>
        <Field required />
      </form>,
    );
    expect(must(container.querySelector('form')).checkValidity()).toBe(false);
  });
});

describe('NumberField reset', () => {
  it('restores the value at mount, reports form-reset and clears the facts', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <form onSubmit={submitHandler()}>
          <Field name="q" defaultValue={2} onValueChange={onValueChange} />
          <button type="submit">Send</button>
          <button type="reset">Reset</button>
        </form>
      </StrictMode>,
    );
    await user.type(spin(), '5');
    await user.tab();
    await user.click(screen.getByText('Send'));
    expect(spin().value).toBe('25');
    onValueChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await act(nextTask);
    expect(spin().value).toBe('2');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(2, expect.objectContaining({ reason: 'form-reset' }));
    for (const fact of ['data-submitted', 'data-dirty', 'data-touched']) expect(group().hasAttribute(fact)).toBe(false);
  });

  it('keeps the value when the reset is canceled', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <form
        onReset={(event) => {
          event.preventDefault();
        }}
      >
        <Field defaultValue={2} onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    onValueChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await act(nextTask);
    expect(spin().value).toBe('3');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('NumberField disabled fieldset', () => {
  it('disables the input, the buttons and the hidden input', () => {
    render(
      <fieldset disabled>
        <Field name="q" defaultValue={1} />
      </fieldset>,
    );
    expect(spin().disabled).toBe(true);
    expect(screen.getAllByRole<HTMLButtonElement>('button').every((button) => button.disabled)).toBe(true);
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
  });
});
