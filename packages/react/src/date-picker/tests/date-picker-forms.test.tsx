// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type SyntheticEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  hiddenInputs,
  must,
  nextTask,
  Picker,
  RangePicker,
  root,
  segment,
  shown,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const submitHandler = (): ReturnType<typeof vi.fn<(event: SyntheticEvent<HTMLFormElement>) => void>> =>
  vi.fn((event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof submitHandler>): FormData => {
  const form = handler.mock.calls[0]?.[0].target;
  if (!(form instanceof HTMLFormElement)) throw new Error('Expected a submit event of a form.');
  return new FormData(form);
};

describe('DatePicker hidden inputs', () => {
  it('are the last element children of the root, as text, and render also without a name', () => {
    render(<Picker defaultValue={new Date(2026, 11, 5, 14, 35)} name="visit" />);
    const input = must(hiddenInputs()[0]);
    expect(root().lastElementChild).toBe(input);
    expect(input.value).toBe('2026-12-05');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.name).toBe('visit');
    cleanup();
    render(<Picker />);
    expect(hiddenInputs()).toHaveLength(1);
    expect(hiddenInputs()[0]?.hasAttribute('name')).toBe(false);
    expect(hiddenInputs()[0]?.value).toBe('');
  });

  it('send the date under the name, also to the form named by the form prop', () => {
    const handler = submitHandler();
    render(
      <>
        <form id="other" onSubmit={handler} />
        <Picker name="visit" form="other" defaultValue="2026-12-05" />
      </>,
    );
    must(document.querySelector<HTMLFormElement>('#other')).requestSubmit();
    expect(dataOf(handler).get('visit')).toBe('2026-12-05');
  });

  it('send the start and the end of a range picker under their own names', () => {
    const handler = submitHandler();
    render(
      <form onSubmit={handler}>
        <RangePicker startName="from" endName="to" defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />
      </form>,
    );
    must(document.querySelector('form')).requestSubmit();
    const data = dataOf(handler);
    expect([data.get('from'), data.get('to')]).toEqual(['2026-12-05', '2026-12-12']);
    expect(root().lastElementChild).toBe(hiddenInputs()[1]);
  });

  it('follow the typed and the picked value and carry required and disabled', async () => {
    const user = userEvent.setup();
    render(<Picker name="visit" required disabled />);
    expect(hiddenInputs()[0]?.required).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    cleanup();
    render(<Picker name="visit" />);
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });
});

describe('DatePicker required', () => {
  it('blocks a native submit while empty and focuses the first editable segment', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    render(
      <form onSubmit={handler}>
        <Picker name="visit" required />
        <button type="submit">Send</button>
      </form>,
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
    expect(root().hasAttribute('data-submitted')).toBe(true);
    await user.keyboard('12052026');
    await user.click(screen.getByText('Send'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(dataOf(handler).get('visit')).toBe('2026-12-05');
  });

  it('blocks a range picker with one empty side', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    render(
      <form onSubmit={handler}>
        <RangePicker startName="from" endName="to" required />
        <button type="submit">Send</button>
      </form>,
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('DatePicker reset and fieldset', () => {
  it('restores the value at mount and reports form-reset', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <form>
          <Picker name="visit" defaultValue="2026-12-05" onValueChange={onValueChange} />
          <button type="reset">Reset</button>
        </form>
      </StrictMode>,
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('6');
    onValueChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await act(nextTask);
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'form-reset' });
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
    expect(root().hasAttribute('data-dirty')).toBe(false);
  });

  it('restores a range picker', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <form>
        <RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(segment('day', 'End date'));
    await user.keyboard('{ArrowUp}');
    onValueChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await act(nextTask);
    expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'form-reset' });
  });

  it('is disabled by a disabled fieldset: segments, trigger and inputs', () => {
    render(
      <fieldset disabled>
        <Picker name="visit" defaultValue="2026-12-05" />
      </fieldset>,
    );
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
    expect(trigger().hasAttribute('disabled')).toBe(true);
  });
});
