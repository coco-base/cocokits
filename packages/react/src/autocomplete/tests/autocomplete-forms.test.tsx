// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement, type SyntheticEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Example, Fruits, gone, input, must, nextTask, reasonsOf, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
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

describe('Autocomplete native participation', () => {
  it('never gives the visible input a name, and submits the value under the name of a hidden input', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Example name="fruit" />
      </form>,
    );
    expect(input().hasAttribute('name')).toBe(false);
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['']);
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler, 1).getAll('fruit')).toEqual(['Cherry']);
    expect(dataOf(handler, 1).getAll('fruit')).toHaveLength(1);
  });

  it('submits one entry per value with multiple, and none while empty', () => {
    const handler = submitHandler();
    const { container, unmount } = render(
      <form onSubmit={handler}>
        <Example name="fruit" multiple defaultValue={['Apple', 'Cherry']} />
      </form>,
    );
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['Apple', 'Cherry']);
    unmount();
    const empty = render(
      <form onSubmit={handler}>
        <Example name="fruit" multiple />
      </form>,
    );
    empty.container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler, 1).has('fruit')).toBe(false);
  });

  it('submits the typed text as the value', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Example name="fruit" />
      </form>,
    );
    await user.click(input());
    await user.keyboard('Kiwi');
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).getAll('fruit')).toEqual(['Kiwi']);
  });

  it('submits the form string of an object value', () => {
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Fruits<{ id: number; name: string }>
          name="user"
          defaultValue={{ id: 7, name: 'Ada' }}
          itemToStringLabel={(user) => user.name}
          itemToStringValue={(user) => String(user.id)}
        />
      </form>,
    );
    expect(input().value).toBe('Ada');
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).getAll('user')).toEqual(['7']);
  });

  it('renders hidden inputs for a name or for required, and none otherwise', () => {
    const { container, rerender } = render(<Example />);
    expect(container.querySelectorAll('input')).toHaveLength(1);
    rerender(<Example key="named" name="fruit" defaultValue="Apple" />);
    const hidden = container.querySelector<HTMLInputElement>('input[name="fruit"]');
    expect(hidden?.value).toBe('Apple');
    expect(hidden?.getAttribute('aria-hidden')).toBe('true');
    expect(hidden?.tabIndex).toBe(-1);
    rerender(<Example key="required" required />);
    expect(container.querySelectorAll('input')).toHaveLength(2);
    expect(container.querySelector<HTMLInputElement>('input[aria-hidden="true"]')?.required).toBe(true);
  });

  it('belongs to the form named by form', () => {
    const handler = submitHandler();
    const { container } = render(
      <>
        <form id="orders" onSubmit={handler} />
        <Example name="fruit" form="orders" defaultValue="Apple" />
      </>,
    );
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).get('fruit')).toBe('Apple');
  });

  it('blocks the submit while required and empty, focuses the input, and passes once chosen', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <Example name="fruit" required />
      </form>,
    );
    const form = must(container.querySelector('form'));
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
    const { container } = render(
      <form>
        <Example name="fruit" required multiple />
      </form>,
    );
    expect(must(container.querySelector('form')).checkValidity()).toBe(false);
  });

  it('does not submit a disabled Autocomplete, and a disabling fieldset disables the input', async () => {
    const handler = submitHandler();
    const { container } = render(
      <form onSubmit={handler}>
        <fieldset disabled>
          <Example name="fruit" defaultValue="Apple" />
        </fieldset>
      </form>,
    );
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).has('fruit')).toBe(false);
    await waitFor(() => {
      expect(input().hasAttribute('disabled')).toBe(true);
    });
  });

  it('restores the value and the text at mount on reset, and reports form-reset', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    const { container } = render(
      <form>
        <Example
          name="fruit"
          defaultValue="Apple"
          onValueChange={onValueChange}
          onInputValueChange={onInputValueChange}
        />
      </form>,
    );
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    await gone();
    expect(input().value).toBe('Cherry');
    onValueChange.mockClear();
    onInputValueChange.mockClear();
    must(container.querySelector('form')).reset();
    await waitFor(() => {
      expect(input().value).toBe('Apple');
    });
    expect(reasonsOf(onValueChange)).toEqual([['Apple', 'form-reset']]);
    expect(onInputValueChange).toHaveBeenCalledWith('Apple');
    expect(container.querySelector<HTMLInputElement>('input[name="fruit"]')?.value).toBe('Apple');
  });

  it.each([
    ['uncontrolled', {}],
    ['controlled', { value: '', onValueChange: vi.fn() }],
  ])('empties a text that is no option on reset: %s', async (_name, props) => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Example name="fruit" requireSelection {...props} />
      </form>,
    );
    await user.click(input());
    await user.keyboard('xyz');
    await user.tab();
    await gone();
    expect(input().value).toBe('xyz');
    must(container.querySelector('form')).reset();
    await waitFor(() => {
      expect(input().value).toBe('');
    });
  });

  it('empties a text that is no option when the app resets the form from code', async () => {
    const user = userEvent.setup();
    const field = (touched: boolean) => <Example requireSelection value="" touched={touched} onValueChange={vi.fn()} />;
    const { rerender } = render(field(false));
    await user.click(input());
    await user.keyboard('xyz');
    await user.tab();
    await gone();
    rerender(field(true));
    expect(input().value).toBe('xyz');
    rerender(field(false));
    expect(input().value).toBe('');
  });

  it('keeps a text that is no option when the app holds an empty text for no value', async () => {
    const user = userEvent.setup();
    function App(): ReactElement {
      const [fruit, setFruit] = useState('Apple');
      return (
        <Example
          requireSelection
          value={fruit}
          onValueChange={(value) => {
            setFruit(typeof value === 'string' ? value : '');
          }}
        />
      );
    }
    render(<App />);
    await user.click(input());
    await user.keyboard('x');
    await user.tab();
    await gone();
    expect(input().value).toBe('Applex');
  });

  it('leaves the error of a blocked submit when the app resets the form from code', async () => {
    const user = userEvent.setup();
    const field = (touched: boolean) => (
      <form>
        <Example requireSelection required name="fruit" value="" touched={touched} onValueChange={vi.fn()} />
        <button>Go</button>
      </form>
    );
    const { rerender } = render(field(true));
    await user.click(input());
    await user.keyboard('xyz');
    await user.click(screen.getByText('Go'));
    await waitFor(() => {
      expect(input().getAttribute('aria-invalid')).toBe('true');
    });
    await user.tab();
    await gone();
    rerender(field(false));
    expect(input().value).toBe('');
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps the text while the user is in the field and touched becomes false', async () => {
    const user = userEvent.setup();
    const field = (touched: boolean) => <Example requireSelection value="" touched={touched} onValueChange={vi.fn()} />;
    const { rerender } = render(field(true));
    await user.click(input());
    await user.keyboard('xyz');
    rerender(field(false));
    expect(input().value).toBe('xyz');
  });

  it('keeps a controlled value over defaultValue on reset', async () => {
    const { container } = render(
      <form>
        <Example name="fruit" value={null} defaultValue="Apple" onValueChange={vi.fn()} />
      </form>,
    );
    must(container.querySelector('form')).reset();
    await nextTask();
    expect(input().value).toBe('');
  });
});
