// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type SyntheticEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Day, group, hiddenInputs, must, segment, shown } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/**
 * Presses the reset button and runs the task where the cdk reports a form reset, on a fake clock that starts only
 * here: the typing before it runs on the real one.
 */
const pressReset = async (): Promise<void> => {
  vi.useFakeTimers();
  fireEvent.click(screen.getByText('Reset'));
  await act(() => vi.runOnlyPendingTimersAsync());
};

const submitHandler = (): ReturnType<typeof vi.fn<(event: SyntheticEvent<HTMLFormElement>) => void>> =>
  vi.fn((event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof submitHandler>): FormData => {
  const form = handler.mock.calls[0]?.[0].target;
  if (!(form instanceof HTMLFormElement)) throw new Error('Expected a submit event of a form.');
  return new FormData(form);
};

describe('DateField hidden input', () => {
  it('is the last element child of the root, after the last segment, with the date as text', () => {
    render(<Day name="day" defaultValue={new Date(2026, 11, 5, 14, 35)} />);
    const [input] = hiddenInputs();
    expect(group().lastElementChild).toBe(input);
    expect(input.previousElementSibling?.getAttribute('data-type')).toBe('year');
    expect(input.value).toBe('2026-12-05');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.hasAttribute('class')).toBe(false);
  });

  it('holds an empty text for an empty field', () => {
    render(<Day name="day" />);
    expect(hiddenInputs()[0]?.value).toBe('');
  });

  it('renders also without a name, with no name attribute', () => {
    render(<Day />);
    expect(hiddenInputs()).toHaveLength(1);
    expect(hiddenInputs()[0]?.hasAttribute('name')).toBe(false);
  });

  it('sends the date under the name, also to the form named by the form prop', () => {
    const handler = submitHandler();
    render(
      <>
        <form id="other" onSubmit={handler} />
        <Day name="day" form="other" defaultValue="2026-12-05" />
      </>,
    );
    must(document.querySelector<HTMLFormElement>('#other')).requestSubmit();
    expect(dataOf(handler).get('day')).toBe('2026-12-05');
  });

  it('follows the typed value', async () => {
    const user = userEvent.setup();
    render(<Day name="day" />);
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });
});

describe('DateField required', () => {
  it('blocks a native submit while empty and focuses the first editable segment', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    render(
      <form onSubmit={handler}>
        <Day name="day" required />
        <button type="submit">Send</button>
      </form>,
    );
    expect(hiddenInputs()[0]?.required).toBe(true);
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
    expect(group().hasAttribute('data-submitted')).toBe(true);
    await user.keyboard('12052026');
    await user.click(screen.getByText('Send'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(dataOf(handler).get('day')).toBe('2026-12-05');
  });

  it('requires with no name too', () => {
    const { container } = render(
      <form>
        <Day required />
      </form>,
    );
    expect(must(container.querySelector('form')).checkValidity()).toBe(false);
  });
});

describe('DateField reset and fieldset', () => {
  it('restores the value at mount and reports form-reset', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <form>
          <Day name="day" defaultValue="2026-12-05" onValueChange={onValueChange} />
          <button type="reset">Reset</button>
        </form>
      </StrictMode>,
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('6');
    onValueChange.mockClear();
    await pressReset();
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'form-reset' });
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
    expect(group().hasAttribute('data-dirty')).toBe(false);
  });

  it('restores an empty field without a name', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Day />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(segment('month'));
    await user.keyboard('12052026');
    await pressReset();
    expect(shown()).toEqual(['mm', 'dd', 'yyyy']);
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
        <Day defaultValue="2026-12-05" onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    onValueChange.mockClear();
    await pressReset();
    expect(shown()[1]).toBe('6');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('is disabled by a disabled fieldset', () => {
    render(
      <fieldset disabled>
        <Day name="day" defaultValue="2026-12-05" />
      </fieldset>,
    );
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
  });
});
