// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { FileUpload } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { Basic, file, fileInput, pick, rootElement } from './fixtures';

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
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(rootElement().hasAttribute('data-submitted')).toBe(false);
  });
});
