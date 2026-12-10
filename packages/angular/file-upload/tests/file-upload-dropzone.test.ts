import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFileUploadImports, type FileUploadChangeDetails, type FileUploadRejection } from '../index';
import { fileList, installFileInputStub, makeFile, must } from './file-input-stub';

interface FakeTransfer {
  types: string[];
  items: { kind: string; type: string }[];
  files: FileList;
  dropEffect: string;
}

/** A script-built drag event that carries files (or, with `files: false`, text). */
function drag(type: string, files: readonly File[] = [], carries = true): Event & { dataTransfer: FakeTransfer } {
  const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer: FakeTransfer };
  event.dataTransfer = {
    types: carries ? ['Files'] : ['text/plain'],
    items: files.map((file) => ({ kind: 'file', type: file.type })),
    files: fileList(files),
    dropEffect: '',
  };
  return event;
}

let stub: { restore(): void };
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  stub.restore();
});

const setup = async (attributes = '') => {
  const files = signal<readonly File[]>([]);
  const changes: FileUploadChangeDetails[] = [];
  const rejections: (readonly FileUploadRejection[])[] = [];
  const rendered = await render(
    `<cck-file-upload aria-label="Files" multiple ${attributes} [(value)]="files"
        (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)">
      <cck-file-upload-dropzone><span class="child">Drop here</span></cck-file-upload-dropzone>
    </cck-file-upload>`,
    {
      imports: [...CckFileUploadImports],
      componentProperties: {
        files,
        onChange: (event: FileUploadChangeDetails) => changes.push(event),
        onRejected: (event: readonly FileUploadRejection[]) => rejections.push(event),
      },
    },
  );
  const zone = must(rendered.container.querySelector<HTMLElement>('cck-file-upload-dropzone'));
  const flush = (): Promise<void> => rendered.fixture.whenStable();
  return { ...rendered, files, changes, rejections, zone, flush };
};

describe('File upload dropzone', () => {
  it('sets data-dragging while a drag with files is over it, and removes it on leave and on drop', async () => {
    const { zone, flush } = await setup();
    const photo = makeFile('a.png', 'image/png');
    zone.dispatchEvent(drag('dragenter', [photo]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(true);
    expect(zone.hasAttribute('data-drag-reject')).toBe(false);
    // A move over a child is no leave.
    must(zone.querySelector('.child')).dispatchEvent(drag('dragenter', [photo]));
    must(zone.querySelector('.child')).dispatchEvent(drag('dragleave', [photo]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(true);
    zone.dispatchEvent(drag('dragleave', [photo]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(false);
    zone.dispatchEvent(drag('dragenter', [photo]));
    zone.dispatchEvent(drag('drop', [photo]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(false);
  });

  it('prevents dragover and drop, gives the drop effect copy, and adds the files with the reason drop', async () => {
    const { zone, files, changes, flush } = await setup();
    const a = makeFile('a.txt');
    const over = drag('dragover', [a]);
    zone.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe('copy');
    const drop = drag('drop', [a]);
    zone.dispatchEvent(drop);
    await flush();
    expect(drop.defaultPrevented).toBe(true);
    expect(files()).toEqual([a]);
    expect(changes[0]).toMatchObject({ value: [a], reason: 'drop' });
    expect(changes[0]?.event?.type).toBe('drop');
    const input = must(document.querySelector<HTMLInputElement>('input[type="file"]'));
    expect([...(input.files ?? [])]).toEqual([a]);
  });

  it('reports a refused dropped file', async () => {
    const { zone, files, rejections } = await setup('accept="image/*"');
    const text = makeFile('a.txt', 'text/plain');
    zone.dispatchEvent(drag('drop', [text]));
    expect(files()).toEqual([]);
    expect(rejections[0]).toEqual([{ file: text, reasons: ['type'] }]);
  });

  it('sets data-drag-reject only when it is certain that no dragged file fits accept', async () => {
    const { zone, flush } = await setup('accept="image/*"');
    zone.dispatchEvent(drag('dragenter', [makeFile('a.pdf', 'application/pdf')]));
    await flush();
    expect(zone.hasAttribute('data-drag-reject')).toBe(true);
    zone.dispatchEvent(drag('dragleave'));
    await flush();
    expect(zone.hasAttribute('data-drag-reject')).toBe(false);
    zone.dispatchEvent(drag('dragenter', [makeFile('a', '')]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(true);
    expect(zone.hasAttribute('data-drag-reject')).toBe(false);
  });

  it('ignores a drag without files', async () => {
    const { zone, flush } = await setup();
    const enter = drag('dragenter', [], false);
    const over = drag('dragover', [], false);
    zone.dispatchEvent(enter);
    zone.dispatchEvent(over);
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(false);
    expect(over.defaultPrevented).toBe(false);
  });

  it.each(['disabled', 'readonly'])('refuses every drop and answers drop effect none while %s', async (attribute) => {
    const { zone, files, changes, flush } = await setup(attribute);
    const a = makeFile('a.txt');
    zone.dispatchEvent(drag('dragenter', [a]));
    await flush();
    expect(zone.hasAttribute('data-dragging')).toBe(false);
    const over = drag('dragover', [a]);
    zone.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe('none');
    const drop = drag('drop', [a]);
    zone.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(files()).toEqual([]);
    expect(changes).toEqual([]);
    expect(zone.getAttribute(`data-${attribute}`)).toBe('');
  });

  it('does nothing on a click and has no role', async () => {
    const { zone, container } = await setup();
    const click = vi.spyOn(must(container.querySelector<HTMLInputElement>('input[type="file"]')), 'click');
    zone.click();
    expect(click).not.toHaveBeenCalled();
    expect(zone.hasAttribute('role')).toBe(false);
    expect(zone.hasAttribute('tabindex')).toBe(false);
  });
});
