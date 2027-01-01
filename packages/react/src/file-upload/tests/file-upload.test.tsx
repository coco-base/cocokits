// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileUpload, type FileUploadChangeDetails, type FileUploadRejection } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { Basic, file, fileInput, inputFiles, pick, rootElement } from './fixtures';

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

describe('FileUpload anatomy', () => {
  it('renders the root group, the trigger and the hidden native input', () => {
    render(
      <StrictMode>
        <Basic />
      </StrictMode>,
    );
    const root = rootElement();
    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Attachments');
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(trigger.classList.contains('cck-file-upload__trigger')).toBe(true);
    expect(trigger.getAttribute('type')).toBe('button');
    const input = fileInput();
    expect(input.type).toBe('file');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(input.style.position).toBe('absolute');
    expect(input.style.clipPath).toBe('inset(50%)');
    expect(root.lastElementChild).toBe(input);
  });

  it('renders the dropzone as a plain div without role or tab stop', () => {
    render(
      <FileUpload.Root aria-label="Attachments">
        <FileUpload.Dropzone data-testid="zone">
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Dropzone>
      </FileUpload.Root>,
    );
    const zone = screen.getByTestId('zone');
    expect(zone.tagName).toBe('DIV');
    expect(zone.className).toBe('cck-file-upload__dropzone');
    expect(zone.hasAttribute('role')).toBe(false);
    expect(zone.hasAttribute('tabindex')).toBe(false);
    expect(zone.hasAttribute('data-dragging')).toBe(false);
  });

  it('puts the facts on the root, the input attributes on the input and the native disabled on the trigger', () => {
    render(<Basic name="docs" accept="image/*" multiple required disabled invalid pending />);
    const root = rootElement();
    for (const fact of ['data-disabled', 'data-required', 'data-invalid', 'data-pending']) {
      expect(root.hasAttribute(fact)).toBe(true);
    }
    expect(root.hasAttribute('data-filled')).toBe(false);
    const input = fileInput();
    expect(input.name).toBe('docs');
    expect(input.accept).toBe('image/*');
    expect(input.multiple).toBe(true);
    expect(input.required).toBe(true);
    expect(input.disabled).toBe(true);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect((trigger as HTMLButtonElement).disabled).toBe(true);
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
  });

  it('gives the form attribute to the input and the id to the root', () => {
    render(<Basic id="uploader" form="other" />);
    expect(rootElement().id).toBe('uploader');
    expect(fileInput().getAttribute('form')).toBe('other');
  });

  it('keeps the consumer class, handlers and ref, and cannot replace a fact', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(<Basic ref={ref} className="mine" onClick={onClick} data-disabled="x" role="region" />);
    expect(ref.current).toBe(rootElement());
    expect(rootElement().className).toBe('cck-file-upload mine');
    expect(rootElement().hasAttribute('data-disabled')).toBe(false);
    expect(rootElement().getAttribute('role')).toBe('group');
    fireEvent.click(rootElement());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders the root and the parts with render, the element and the function form', () => {
    const rootRef = createRef<HTMLElement>();
    render(
      <FileUpload.Root aria-label="Files" render={<section ref={rootRef} data-own="1" />} data-testid="root">
        <FileUpload.Dropzone render={(props) => <p {...props} data-testid="zone" />} />
        <FileUpload.Trigger render={<a role="button" href="#x" />} />
      </FileUpload.Root>,
    );
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('SECTION');
    expect(rootRef.current).toBe(root);
    expect(root.className).toBe('cck-file-upload');
    expect(root.getAttribute('data-own')).toBe('1');
    expect(screen.getByTestId('zone').tagName).toBe('P');
    expect(screen.getByTestId('zone').className).toBe('cck-file-upload__dropzone');
    expect(fileInput().parentElement).toBe(root);
  });

  it('throws for a trigger and a dropzone outside a root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<FileUpload.Trigger />)).toThrow(
      'CocoKits: <FileUpload.Trigger> must be placed within <FileUpload.Root>.',
    );
    expect(() => render(<FileUpload.Dropzone />)).toThrow(
      'CocoKits: <FileUpload.Dropzone> must be placed within <FileUpload.Root>.',
    );
  });
});

describe('FileUpload pick', () => {
  it('adds the fitting file, reports the change then the rejection, and leaves only the fitting file in the input', () => {
    const calls: string[] = [];
    let details: FileUploadChangeDetails | undefined;
    let rejected: readonly FileUploadRejection[] = [];
    render(
      <Basic
        multiple
        maxSize={5}
        onValueChange={(value, next) => {
          calls.push(`change:${value.map((f) => f.name).join(',')}`);
          details = next;
        }}
        onReject={(items) => {
          calls.push('reject');
          rejected = items;
        }}
      />,
    );
    const small = file('a.txt', 3);
    const big = file('b.txt', 9);
    pick([small, big]);
    expect(calls).toEqual(['change:a.txt', 'reject']);
    expect(details?.reason).toBe('pick');
    expect(details?.event?.type).toBe('change');
    expect(rejected).toEqual([{ file: big, reasons: ['size'] }]);
    expect(inputFiles()).toEqual([small]);
    expect(rootElement().hasAttribute('data-filled')).toBe(true);
    expect(rootElement().hasAttribute('data-dirty')).toBe(true);
  });

  it('replaces the file without multiple and refuses the others with count', () => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(<Basic onValueChange={onValueChange} onReject={onReject} />);
    const [a, b, c] = [file('a'), file('b'), file('c')];
    pick([a, b, c]);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual([a]);
    expect(onReject.mock.calls[0]?.[0]).toEqual([
      { file: b, reasons: ['count'] },
      { file: c, reasons: ['count'] },
    ]);
    pick([b]);
    expect(onValueChange.mock.calls[1]?.[0]).toEqual([b]);
    expect(inputFiles()).toEqual([b]);
  });

  it('adds under multiple after the current files and stops at maxFiles', () => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(<Basic multiple maxFiles={3} onValueChange={onValueChange} onReject={onReject} />);
    const files = [file('1'), file('2'), file('3'), file('4')];
    pick(files.slice(0, 2));
    pick(files.slice(2));
    expect(onValueChange.mock.calls[1]?.[0]).toEqual(files.slice(0, 3));
    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: files[3], reasons: ['count'] }]);
    expect(inputFiles()).toEqual(files.slice(0, 3));
  });

  it('refuses a file of the wrong type and keeps the value', () => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(<Basic accept="image/*,.pdf" onValueChange={onValueChange} onReject={onReject} />);
    pick([file('a.txt', 1, 'text/plain')]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: expect.any(File) as File, reasons: ['type'] }]);
    expect(inputFiles()).toEqual([]);
    expect(rootElement().hasAttribute('data-invalid')).toBe(false);
    pick([file('b.PDF')]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('writes the value back after a cancel or an empty change, and reports nothing', () => {
    const onValueChange = vi.fn();
    render(<Basic onValueChange={onValueChange} />);
    const a = file('a');
    pick([a]);
    onValueChange.mockClear();
    // The browser emptied the input.
    fileInput().files = [] as unknown as FileList;
    pick([]);
    expect(inputFiles()).toEqual([a]);
    fileInput().files = [] as unknown as FileList;
    fileInput().dispatchEvent(new Event('cancel'));
    expect(inputFiles()).toEqual([a]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps a pick over a value the parent keeps, and writes it out when the parent passes another list', () => {
    const a = file('a');
    const kept: File[] = [];
    const { rerender } = render(<Basic value={kept} onValueChange={() => undefined} />);
    pick([a]);
    rerender(<Basic value={kept} onValueChange={() => undefined} />);
    expect(inputFiles()).toEqual([a]);
    expect(rootElement().hasAttribute('data-filled')).toBe(true);
    rerender(<Basic value={[]} onValueChange={() => undefined} />);
    expect(inputFiles()).toEqual([]);
    expect(rootElement().hasAttribute('data-filled')).toBe(false);
  });
});

describe('FileUpload value', () => {
  it('shows a value the parent sets in the input, reports nothing and skips the checks', () => {
    const onValueChange = vi.fn();
    const a = file('a');
    const b = file('b', 99);
    const { rerender } = render(<Basic value={[]} maxSize={5} onValueChange={onValueChange} />);
    rerender(<Basic value={[a, b]} maxSize={5} onValueChange={onValueChange} />);
    expect(inputFiles()).toEqual([a, b]);
    expect(rootElement().hasAttribute('data-filled')).toBe(true);
    rerender(<Basic value={[b]} maxSize={5} onValueChange={onValueChange} />);
    expect(inputFiles()).toEqual([b]);
    rerender(<Basic value={[]} maxSize={5} onValueChange={onValueChange} />);
    expect(inputFiles()).toEqual([]);
    expect(rootElement().hasAttribute('data-filled')).toBe(false);
    expect(rootElement().hasAttribute('data-dirty')).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('empties the value on a form reset and reports form-reset', async () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <Basic name="docs" onValueChange={onValueChange} />
      </form>,
    );
    pick([file('a')]);
    onValueChange.mockClear();
    act(() => {
      container.querySelector('form')?.reset();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual([]);
    expect((onValueChange.mock.calls[0]?.[1] as FileUploadChangeDetails).reason).toBe('form-reset');
    expect(inputFiles()).toEqual([]);
    expect(rootElement().hasAttribute('data-dirty')).toBe(false);
  });

  it('sets data-touched when the focus leaves the root and data-focused while it is inside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Basic />
        <button type="button">Outside</button>
      </>,
    );
    expect(rootElement().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(rootElement().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    expect(rootElement().hasAttribute('data-focused')).toBe(false);
    expect(rootElement().hasAttribute('data-touched')).toBe(true);
  });

  it('lets the given facts win over the tracked ones', () => {
    render(<Basic touched dirty submitted />);
    for (const fact of ['data-touched', 'data-dirty', 'data-submitted']) {
      expect(rootElement().hasAttribute(fact)).toBe(true);
    }
  });
});

describe('FileUpload trigger', () => {
  it('opens the dialog of the input on a click, Enter and Space', async () => {
    const user = userEvent.setup();
    render(<Basic />);
    const click = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    await user.click(trigger);
    expect(click).toHaveBeenCalledTimes(1);
    trigger.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(click).toHaveBeenCalledTimes(3);
  });

  it('stays focusable and opens nothing while read-only', async () => {
    const user = userEvent.setup();
    render(<Basic readOnly />);
    const click = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect((trigger as HTMLButtonElement).disabled).toBe(false);
    expect(trigger.hasAttribute('data-readonly')).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    expect(click).not.toHaveBeenCalled();
  });

  it('does not open the dialog when the consumer prevents the click', async () => {
    const user = userEvent.setup();
    render(
      <FileUpload.Root aria-label="Files">
        <FileUpload.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Choose
        </FileUpload.Trigger>
      </FileUpload.Root>,
    );
    const click = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(click).not.toHaveBeenCalled();
  });
});

describe('FileUpload failed validation', () => {
  it('shows data-invalid and data-submitted and moves the focus to the first enabled trigger', async () => {
    vi.useFakeTimers();
    render(
      <FileUpload.Root aria-label="Files" required>
        <FileUpload.Trigger>First</FileUpload.Trigger>
        <FileUpload.Trigger>Second</FileUpload.Trigger>
      </FileUpload.Root>,
    );
    act(() => {
      fileInput().dispatchEvent(new Event('invalid'));
    });
    expect(rootElement().hasAttribute('data-invalid')).toBe(true);
    expect(rootElement().hasAttribute('data-submitted')).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
    fileInput().focus();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
  });

  it('is invalid while required and empty, valid after a pick', () => {
    render(<Basic required />);
    expect(rootElement().hasAttribute('data-invalid')).toBe(true);
    pick([file('a')]);
    expect(rootElement().hasAttribute('data-invalid')).toBe(false);
  });
});
