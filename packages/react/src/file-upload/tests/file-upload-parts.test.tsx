// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFileUploadContext, type FileUploadContextValue } from '../file-upload-context';
import { FileUpload, type FileUploadElement } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { file, fileInput, inputFiles, pick, rootElement } from './fixtures';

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

describe('FileUpload render element', () => {
  const override = <button disabled={false} type="submit" className="mine" data-own="1" />;
  const facts = <section data-disabled={undefined} role="region" data-testid="part" className="mine" />;

  it.each([
    {
      part: 'Root',
      ui: (
        <FileUpload.Root
          aria-label="Files"
          disabled
          render={<section role="region" data-disabled="x" className="mine" />}
        >
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Root>
      ),
      selector: '.cck-file-upload',
      attributes: { role: 'group', 'data-disabled': '' },
    },
    {
      part: 'Trigger',
      ui: (
        <FileUpload.Root aria-label="Files" disabled>
          <FileUpload.Trigger render={override} />
        </FileUpload.Root>
      ),
      selector: '.cck-file-upload__trigger',
      attributes: { type: 'button', disabled: '', 'data-disabled': '', 'data-own': '1' },
    },
    {
      part: 'Dropzone',
      ui: (
        <FileUpload.Root aria-label="Files" disabled>
          <FileUpload.Dropzone render={<div data-disabled="x" data-dragging="x" className="mine" />} />
        </FileUpload.Root>
      ),
      selector: '.cck-file-upload__dropzone',
      attributes: { 'data-disabled': '', 'data-dragging': null },
    },
  ])('cannot replace a state attribute of $part', ({ ui, selector, attributes }) => {
    render(ui);
    const element = document.querySelector(selector);
    expect(element?.classList.contains('mine')).toBe(true);
    for (const [name, value] of Object.entries(attributes)) {
      expect(element?.getAttribute(name), name).toBe(value);
    }
  });

  it('keeps the ref and the handler of the element', () => {
    const ref = vi.fn();
    const onClick = vi.fn();
    render(
      <FileUpload.Root aria-label="Files">
        <FileUpload.Trigger render={<button ref={ref} onClick={onClick} {...facts.props} />} />
      </FileUpload.Root>,
    );
    act(() => {
      screen.getByTestId('part').click();
    });
    expect(ref).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('FileUpload context', () => {
  it('keeps one value and one register over several root renders', () => {
    const seen = new Set<FileUploadContextValue>();
    let rerenderRoot = (): void => undefined;
    function Probe(): null {
      seen.add(useFileUploadContext('Probe'));
      return null;
    }
    function App(): ReactElement {
      const [count, setCount] = useState(0);
      rerenderRoot = () => {
        setCount((value) => value + 1);
      };
      return (
        <FileUpload.Root aria-label="Files" data-count={count}>
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
          <Probe />
        </FileUpload.Root>
      );
    }
    render(<App />);
    act(rerenderRoot);
    act(rerenderRoot);
    expect(rootElement().getAttribute('data-count')).toBe('2');
    expect(seen.size).toBe(1);
  });
});

describe('FileUpload deferred focus', () => {
  it('runs no focus call when the root unmounts before the frame', async () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <FileUpload.Root aria-label="Files" required>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Root>,
    );
    act(() => {
      fileInput().dispatchEvent(new Event('invalid'));
    });
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    unmount();
    await vi.advanceTimersByTimeAsync(40);
    expect(cancel).toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
  });
});

describe('FileUpload handle', () => {
  it('focuses the first enabled trigger with focus() and its options, on the root element', () => {
    const ref = createRef<FileUploadElement>();
    render(
      <StrictMode>
        <FileUpload.Root ref={ref} aria-label="Files">
          <fieldset disabled>
            <FileUpload.Trigger>Off</FileUpload.Trigger>
          </fieldset>
          <FileUpload.Trigger>First</FileUpload.Trigger>
          <FileUpload.Trigger>Second</FileUpload.Trigger>
        </FileUpload.Root>
      </StrictMode>,
    );
    expect(ref.current).toBe(rootElement());
    const first = screen.getByRole('button', { name: 'First' });
    const focus = vi.spyOn(first, 'focus');
    act(() => {
      ref.current?.focus({ preventScroll: true });
    });
    expect(document.activeElement).toBe(first);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('focuses nothing while the root is disabled, also with a trigger that is no native button', () => {
    const ref = createRef<FileUploadElement>();
    render(
      <FileUpload.Root ref={ref} aria-label="Files" disabled>
        <FileUpload.Trigger>Native</FileUpload.Trigger>
        <FileUpload.Trigger nativeButton={false} render={<div />}>
          Other
        </FileUpload.Trigger>
      </FileUpload.Root>,
    );
    act(() => {
      ref.current?.focus();
    });
    expect(document.activeElement).toBe(document.body);
  });

  it('clears touched, dirty, submitted and a blocked submit with reset(), and keeps the files', async () => {
    const user = userEvent.setup();
    const ref = createRef<FileUploadElement>();
    const onValueChange = vi.fn();
    const { container } = render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <FileUpload.Root ref={ref} aria-label="Files" onValueChange={onValueChange}>
          <FileUpload.Trigger>Choose</FileUpload.Trigger>
        </FileUpload.Root>
        <button type="button">Outside</button>
      </form>,
    );
    const facts = (): string[] =>
      ['data-touched', 'data-dirty', 'data-submitted'].filter((name) => rootElement().hasAttribute(name));
    const chosen = file('a');
    pick([chosen]);
    act(() => {
      ref.current?.focus();
    });
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    act(() => {
      container.querySelector('form')?.requestSubmit();
    });
    expect(facts()).toEqual(['data-touched', 'data-dirty', 'data-submitted']);
    onValueChange.mockClear();
    act(() => {
      ref.current?.reset();
    });
    expect(facts()).toEqual([]);
    expect(inputFiles()).toEqual([chosen]);
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => {
      fileInput().dispatchEvent(new Event('invalid'));
    });
    expect(facts()).toEqual(['data-submitted']);
    act(() => {
      ref.current?.reset();
    });
    expect(facts()).toEqual([]);
  });
});

describe('FileUpload trigger with nativeButton={false}', () => {
  const view = (root: { disabled?: boolean; readOnly?: boolean } = {}): ReactElement => (
    <StrictMode>
      <FileUpload.Root aria-label="Files" {...root}>
        <FileUpload.Trigger nativeButton={false} render={<div />}>
          Choose
        </FileUpload.Trigger>
      </FileUpload.Root>
    </StrictMode>
  );
  const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Choose' });

  it('gets the button role and a tab stop, and opens on a click, Enter and Space', async () => {
    const user = userEvent.setup();
    render(view());
    const open = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
    expect(trigger().tagName).toBe('DIV');
    expect(trigger().hasAttribute('type')).toBe(false);
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{Enter}');
    expect(open).toHaveBeenCalledTimes(1);
    await user.keyboard(' ');
    expect(open).toHaveBeenCalledTimes(2);
    await user.click(trigger());
    expect(open).toHaveBeenCalledTimes(3);
  });

  it.each([
    { lock: 'disabled', root: { disabled: true }, tabIndex: -1 },
    { lock: 'read-only', root: { readOnly: true }, tabIndex: 0 },
  ])('has aria-disabled and opens nothing while $lock', async ({ root, tabIndex }) => {
    const user = userEvent.setup();
    render(view(root));
    const open = vi.spyOn(fileInput(), 'click').mockImplementation(() => undefined);
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
    expect(trigger().hasAttribute('disabled')).toBe(false);
    expect(trigger().tabIndex).toBe(tabIndex);
    act(() => {
      trigger().focus();
    });
    await user.keyboard('{Enter} ');
    await user.click(trigger());
    expect(open).not.toHaveBeenCalled();
  });

  it('logs an error in development when the element does not match nativeButton', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <FileUpload.Root aria-label="Files">
        <FileUpload.Trigger render={<div />}>Choose</FileUpload.Trigger>
      </FileUpload.Root>,
    );
    expect(error).toHaveBeenCalledWith(expect.stringContaining('<FileUpload.Trigger> expects a native <button>'));
  });
});
