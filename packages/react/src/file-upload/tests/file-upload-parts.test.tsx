// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFileUploadContext, type FileUploadContextValue } from '../file-upload-context';
import { FileUpload } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { fileInput, rootElement } from './fixtures';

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
