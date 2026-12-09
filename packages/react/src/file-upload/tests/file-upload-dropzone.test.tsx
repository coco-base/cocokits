// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileUpload, type FileUploadRootProps } from '../index';
import { installFileInputStub, type FileInputStub } from './file-input-stub';
import { file, fileInput, inputFiles, rootElement } from './fixtures';

let stub: FileInputStub;
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
  vi.restoreAllMocks();
});

function Zone(props: Partial<FileUploadRootProps> = {}): ReactElement {
  return (
    <StrictMode>
      <FileUpload.Root aria-label="Attachments" {...props}>
        <FileUpload.Dropzone data-testid="zone">
          <span data-testid="child">Drop here</span>
          <FileUpload.Trigger>Browse</FileUpload.Trigger>
        </FileUpload.Dropzone>
      </FileUpload.Root>
    </StrictMode>
  );
}

interface Drag {
  readonly types?: readonly string[];
  readonly files?: readonly File[];
  readonly items?: readonly { kind: string; type: string }[];
}

/** A drag event the way a script builds one: the plain object has what the machine reads. */
function drag(type: string, target: Element, init: Drag = {}): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const dataTransfer = {
    types: init.types ?? ['Files'],
    files: init.files ?? [],
    items: init.items ?? [],
    dropEffect: 'none',
  };
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

const dropEffect = (event: Event): string =>
  (event as unknown as { dataTransfer: { dropEffect: string } }).dataTransfer.dropEffect;
const zone = (): HTMLElement => screen.getByTestId('zone');

describe('FileUpload dropzone', () => {
  it('sets data-dragging during a drag that carries files, and removes it on leave', () => {
    render(<Zone />);
    drag('dragenter', zone());
    expect(zone().hasAttribute('data-dragging')).toBe(true);
    const over = drag('dragover', zone());
    expect(over.defaultPrevented).toBe(true);
    expect(dropEffect(over)).toBe('copy');
    drag('dragleave', zone());
    expect(zone().hasAttribute('data-dragging')).toBe(false);
  });

  it('keeps data-dragging while the drag moves over a child, removes it on drag end', () => {
    render(<Zone />);
    const child = screen.getByTestId('child');
    drag('dragenter', zone());
    drag('dragenter', child);
    drag('dragleave', zone());
    expect(zone().hasAttribute('data-dragging')).toBe(true);
    drag('dragleave', child);
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    drag('dragenter', zone());
    drag('dragend', zone());
    expect(zone().hasAttribute('data-dragging')).toBe(false);
  });

  it('ignores a drag without files', () => {
    render(<Zone />);
    const enter = drag('dragenter', zone(), { types: ['text/plain'] });
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    const over = drag('dragover', zone(), { types: ['text/plain'] });
    expect(enter.defaultPrevented).toBe(false);
    expect(over.defaultPrevented).toBe(false);
  });

  it('sets data-drag-reject only when it is certain that no dragged file fits accept', () => {
    const png = { kind: 'file', type: 'image/png' };
    const pdf = { kind: 'file', type: 'application/pdf' };
    const unknown = { kind: 'file', type: '' };
    const rows: readonly (readonly [string | undefined, typeof png, boolean])[] = [
      ['image/*', pdf, true],
      ['image/*', png, false],
      ['.png', pdf, false],
      ['image/*', unknown, false],
      [undefined, pdf, false],
    ];
    for (const [accept, item, rejected] of rows) {
      const { unmount } = render(<Zone accept={accept} />);
      drag('dragenter', zone(), { items: [item] });
      expect(zone().hasAttribute('data-dragging')).toBe(true);
      expect(zone().hasAttribute('data-drag-reject'), `${accept ?? 'none'} ${item.type}`).toBe(rejected);
      unmount();
    }
  });

  it('adds the dropped files through the check, with the reason drop', () => {
    const onValueChange = vi.fn();
    const onReject = vi.fn();
    render(<Zone multiple maxSize={5} onValueChange={onValueChange} onReject={onReject} />);
    const small = file('a.txt', 3);
    const big = file('b.txt', 9);
    drag('dragenter', zone());
    const dropped = drag('drop', zone(), { files: [small, big] });
    expect(dropped.defaultPrevented).toBe(true);
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual([small]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'drop' });
    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: big, reasons: ['size'] }]);
    expect(inputFiles()).toEqual([small]);
    expect(rootElement().hasAttribute('data-dirty')).toBe(true);
  });

  it.each([
    ['disabled', { disabled: true }],
    ['read-only', { readOnly: true }],
  ])('sets nothing, prevents the default and takes nothing while %s', (_name, props) => {
    const onValueChange = vi.fn();
    render(<Zone {...props} onValueChange={onValueChange} />);
    drag('dragenter', zone());
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    const over = drag('dragover', zone());
    expect(over.defaultPrevented).toBe(true);
    expect(dropEffect(over)).toBe('none');
    const dropped = drag('drop', zone(), { files: [file('a')] });
    expect(dropped.defaultPrevented).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(inputFiles()).toEqual([]);
    expect(zone().hasAttribute(`data-${'disabled' in props ? 'disabled' : 'readonly'}`)).toBe(true);
  });

  it('opens nothing on a click of the zone itself', () => {
    render(<Zone />);
    const click = vi.spyOn(fileInput(), 'click');
    act(() => {
      zone().click();
    });
    expect(click).not.toHaveBeenCalled();
  });

  it('removes its listeners on unmount', () => {
    const { unmount } = render(<Zone />);
    const element = zone();
    unmount();
    const event = drag('dragover', element);
    expect(event.defaultPrevented).toBe(false);
  });
});
