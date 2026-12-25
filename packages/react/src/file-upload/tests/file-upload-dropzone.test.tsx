// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type DragEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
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

  const png = { kind: 'file', type: 'image/png' };
  const pdf = { kind: 'file', type: 'application/pdf' };
  const unknown = { kind: 'file', type: '' };
  it.each([
    { name: 'a PDF for images', accept: 'image/*', item: pdf, rejected: true },
    { name: 'a PNG for images', accept: 'image/*', item: png, rejected: false },
    { name: 'an extension token, names unknown', accept: '.png', item: pdf, rejected: false },
    { name: 'a file without a type', accept: 'image/*', item: unknown, rejected: false },
    { name: 'no accept', accept: undefined, item: pdf, rejected: false },
  ])('sets data-drag-reject only when it is certain that no file fits: $name', ({ accept, item, rejected }) => {
    render(<Zone accept={accept} />);
    drag('dragenter', zone(), { items: [item] });
    expect(zone().hasAttribute('data-dragging')).toBe(true);
    expect(zone().hasAttribute('data-drag-reject')).toBe(rejected);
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
    { lock: 'disabled', attribute: 'data-disabled', props: { disabled: true } },
    { lock: 'read-only', attribute: 'data-readonly', props: { readOnly: true } },
  ])('sets nothing, prevents the default and takes nothing while $lock', ({ attribute, props }) => {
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
    expect(zone().hasAttribute(attribute)).toBe(true);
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

  const veto = (event: { preventDefault(): void }): void => {
    event.preventDefault();
  };
  it.each([
    {
      name: 'on the Dropzone',
      zoneUi: (onDrop: (event: DragEvent) => void) => <FileUpload.Dropzone data-testid="zone" onDrop={onDrop} />,
    },
    {
      name: 'on its render element',
      zoneUi: (onDrop: (event: DragEvent) => void) => (
        <FileUpload.Dropzone data-testid="zone" render={<section onDrop={onDrop} />} />
      ),
    },
  ])('runs a consumer onDrop $name before the files are added, and takes its veto', ({ zoneUi }) => {
    const calls: string[] = [];
    let prevent = false;
    render(
      <FileUpload.Root aria-label="Files" onValueChange={() => calls.push('change')}>
        {zoneUi((event) => {
          calls.push('drop');
          if (prevent) veto(event);
        })}
      </FileUpload.Root>,
    );
    drag('drop', zone(), { files: [file('a')] });
    expect(calls).toEqual(['drop', 'change']);
    calls.length = 0;
    prevent = true;
    drag('drop', zone(), { files: [file('b')] });
    expect(calls).toEqual(['drop']);
  });

  const layouts = [
    { name: 'two dropzones in one root', nestedRoots: false, owner: 'outer' },
    { name: 'the dropzone of a nested root', nestedRoots: true, owner: 'inner' },
  ];
  /** A dropzone inside a dropzone, of the same root or of a root of its own. */
  function renderNested(nestedRoots: boolean, onInnerDrop?: (event: DragEvent) => void) {
    const changes: [root: string, files: readonly File[], reason: string][] = [];
    const record: (root: string) => FileUploadRootProps['onValueChange'] = (root) => (files, details) =>
      changes.push([root, files, details.reason]);
    const inner = <FileUpload.Dropzone data-testid="inner" onDrop={onInnerDrop} />;
    render(
      <StrictMode>
        <FileUpload.Root aria-label="Outer" onValueChange={record('outer')}>
          <FileUpload.Dropzone>
            {nestedRoots ? (
              <FileUpload.Root aria-label="Inner" onValueChange={record('inner')}>
                {inner}
              </FileUpload.Root>
            ) : (
              inner
            )}
          </FileUpload.Dropzone>
        </FileUpload.Root>
      </StrictMode>,
    );
    return changes;
  }

  it.each(layouts)('adds a drop once, through the nearest dropzone: $name', ({ nestedRoots, owner }) => {
    const changes = renderNested(nestedRoots);
    const dropped = file('a.txt');
    const event = drag('drop', screen.getByTestId('inner'), { files: [dropped] });
    expect(changes).toEqual([[owner, [dropped], 'drop']]);
    expect(event.defaultPrevented).toBe(true);
  });

  it.each(layouts)('adds nothing when the inner onDrop prevents the default: $name', ({ nestedRoots }) => {
    const onInnerDrop = vi.fn(veto);
    const changes = renderNested(nestedRoots, onInnerDrop);
    const event = drag('drop', screen.getByTestId('inner'), { files: [file('a')] });
    expect(onInnerDrop).toHaveBeenCalledTimes(1);
    expect(changes).toEqual([]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('takes no drop of a portal inside the zone', () => {
    const onValueChange = vi.fn();
    render(
      <FileUpload.Root aria-label="Files" onValueChange={onValueChange}>
        <FileUpload.Dropzone>
          {createPortal(<div data-testid="portal">Outside</div>, document.body)}
        </FileUpload.Dropzone>
      </FileUpload.Root>,
    );
    drag('drop', screen.getByTestId('portal'), { files: [file('a')] });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
