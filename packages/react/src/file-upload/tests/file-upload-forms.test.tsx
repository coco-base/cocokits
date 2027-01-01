// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { FileUpload } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { Basic, file, fileInput, inputFiles, pick, rootElement } from './fixtures';

function formOf(container: HTMLElement): HTMLFormElement {
  const form = container.querySelector('form');
  if (form === null) throw new Error('No form rendered.');
  return form;
}

let stub: FileInputStub;
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Field(): ReactElement {
  return (
    <StrictMode>
      <FormField
        id="docs"
        data-testid="field"
        label={<Label>Attachments</Label>}
        hint={<Hint>Up to 1 MB.</Hint>}
        error={<FieldError>Add a file.</FieldError>}
      >
        <FileUpload.Root>
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Root>
      </FormField>
    </StrictMode>
  );
}

describe('FileUpload in a FormField', () => {
  it('is the labelled group: the Label names it and the hint describes it', () => {
    render(<Field />);
    const root = rootElement();
    expect(root.id).toBe('docs-control');
    const labelId = screen.getByText('Attachments').id;
    expect(labelId).not.toBe('');
    expect(root.getAttribute('aria-labelledby')).toBe(labelId);
    expect(root.getAttribute('aria-describedby')).toContain(screen.getByText('Up to 1 MB.').id);
    expect(screen.getByRole('group', { name: 'Attachments' })).toBe(root);
  });

  it('shows the facts of the field on the root, the trigger and the input', () => {
    render(
      <FormField disabled>
        <FileUpload.Root aria-label="Files">
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Root>
      </FormField>,
    );
    expect(rootElement().hasAttribute('data-disabled')).toBe(true);
    expect(fileInput().disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Choose' }).disabled).toBe(true);
  });

  it.each(['.cck-form-field__input-wrapper', '.child'])(
    'focuses the trigger on a press on the empty space of the field (%s), and keeps its focus on the next press',
    async (space) => {
      const user = userEvent.setup();
      const onBlur = vi.fn();
      render(
        <FormField>
          <FileUpload.Root aria-label="Files" onBlur={onBlur}>
            <FileUpload.Dropzone>
              <span className="child">Drop here</span>
              <FileUpload.Trigger>Choose</FileUpload.Trigger>
            </FileUpload.Dropzone>
          </FileUpload.Root>
        </FormField>,
      );
      const click = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
      const pressed = document.querySelector<HTMLElement>(space) ?? document.body;
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      expect(onBlur).not.toHaveBeenCalled();
      expect(click).not.toHaveBeenCalled();
    },
  );
});

describe('FileUpload in a form', () => {
  it('blocks a submit while required and empty, and is valid in the form after a pick', () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => {
      event.preventDefault();
    });
    const { container } = render(
      <form onSubmit={onSubmit}>
        <Basic name="docs" required />
      </form>,
    );
    const form = formOf(container);
    expect(form.checkValidity()).toBe(false);
    act(() => {
      form.requestSubmit();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(rootElement().hasAttribute('data-invalid')).toBe(true);
    expect(rootElement().hasAttribute('data-submitted')).toBe(true);
    // jsdom does not read the stubbed list for validity; real browsers do (the e2e spec).
    pick([file('a')]);
    expect(rootElement().hasAttribute('data-invalid')).toBe(false);
  });

  it('is disabled by a disabled fieldset', () => {
    render(
      <fieldset disabled>
        <Basic />
      </fieldset>,
    );
    expect(rootElement().hasAttribute('data-disabled')).toBe(true);
    expect(fileInput().disabled).toBe(true);
  });

  it('marks the root submitted on a submit attempt and clears it on reset', async () => {
    vi.useFakeTimers();
    const { container } = render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <Basic />
      </form>,
    );
    const form = formOf(container);
    act(() => {
      form.requestSubmit();
    });
    expect(rootElement().hasAttribute('data-submitted')).toBe(true);
    act(() => {
      form.reset();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(rootElement().hasAttribute('data-submitted')).toBe(false);
  });

  it('has no FormData entry while disabled', () => {
    const { container } = render(
      <form>
        <Basic name="docs" disabled />
      </form>,
    );
    expect([...new FormData(formOf(container)).keys()]).toEqual([]);
  });

  it('empties a root outside its form on the reset of the form it names', async () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const { container } = render(
      <>
        <form id="upload" />
        <Basic name="docs" form="upload" onValueChange={onValueChange} />
      </>,
    );
    pick([file('a')]);
    onValueChange.mockClear();
    act(() => {
      formOf(container).reset();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(onValueChange.mock.calls[0]?.[0]).toEqual([]);
    expect(inputFiles()).toEqual([]);
  });
});

describe('FileUpload after a lock or an empty list', () => {
  it.each([
    { lock: 'disabled', props: { disabled: true } },
    { lock: 'read-only', props: { readOnly: true } },
  ])('adds nothing and calls no handler for a pick that arrives while $lock', ({ props }) => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    const handlers = { onValueChange, onReject, maxSize: 5 };
    const { rerender } = render(<Basic {...handlers} />);
    const kept = file('a');
    pick([kept]);
    onValueChange.mockClear();
    rerender(<Basic {...handlers} {...props} />);
    pick([file('b'), file('big', 9)]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
    expect(inputFiles()).toEqual([kept]);
  });

  it.each([
    { name: 'uncontrolled', props: {} },
    { name: 'controlled with value={[]}', props: { value: [] as File[] } },
  ])('resets the facts of an empty list without a change, $name', async ({ props }) => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const view = (bound: typeof props): ReactElement => (
      <form>
        <Basic {...bound} required onValueChange={onValueChange} />
        <button type="button">Outside</button>
      </form>
    );
    const { container, rerender } = render(view(props));
    // Only an empty list of the parent can be dirty: the parent wrote it over the pick.
    if (props.value) {
      pick([file('a')]);
      rerender(view({ value: [] }));
    }
    onValueChange.mockClear();
    expect(rootElement().hasAttribute('data-dirty')).toBe(props.value !== undefined);
    act(() => {
      screen.getByRole('button', { name: 'Choose' }).focus();
      screen.getByRole('button', { name: 'Outside' }).focus();
      fileInput().dispatchEvent(new Event('invalid'));
    });
    expect(rootElement().hasAttribute('data-touched')).toBe(true);
    expect(rootElement().hasAttribute('data-submitted')).toBe(true);
    act(() => {
      formOf(container).reset();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(onValueChange).not.toHaveBeenCalled();
    for (const fact of ['data-touched', 'data-dirty', 'data-submitted']) {
      expect(rootElement().hasAttribute(fact), fact).toBe(false);
    }
  });

  it('keeps no data-invalid after a blocked submit once required is off', () => {
    const { rerender } = render(<Basic required />);
    act(() => {
      fileInput().dispatchEvent(new Event('invalid'));
    });
    expect(rootElement().hasAttribute('data-invalid')).toBe(true);
    rerender(<Basic />);
    expect(rootElement().hasAttribute('data-invalid')).toBe(false);
    expect(rootElement().hasAttribute('data-submitted')).toBe(true);
  });
});
