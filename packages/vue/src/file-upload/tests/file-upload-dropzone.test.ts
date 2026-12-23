// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mountView } from '../../internal/tests/mount-helpers';
import { FileUploadDropzone } from '../index';
import { fileList, installFileInputStub, makeFile } from './file-input-stub';
import { bound, inputOf, namesOf, upload, zoneUpload } from './fixtures';

interface FakeTransfer {
  types: string[];
  items: { kind: string; type: string }[];
  files: FileList;
  dropEffect: string;
}

/** A script-built drag event that carries files (or, with `carries: false`, text). */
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
  cleanup();
  stub.restore();
  vi.restoreAllMocks();
});

const zone = (): HTMLElement => screen.getByTestId('zone');

describe('File upload dropzone', () => {
  it('renders a div with the class, no role and no tab stop', () => {
    mountView(() => zoneUpload());
    expect(zone().tagName).toBe('DIV');
    expect(zone().className).toBe('cck-file-upload__dropzone');
    expect(zone().hasAttribute('role')).toBe(false);
    expect(zone().hasAttribute('tabindex')).toBe(false);
  });

  it('sets data-dragging while a drag with files is over it, and removes it on leave and on drop', async () => {
    mountView(() => zoneUpload({ multiple: true }));
    const photo = makeFile('a.png', 'image/png');
    zone().dispatchEvent(drag('dragenter', [photo]));
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(true);
    expect(zone().hasAttribute('data-drag-reject')).toBe(false);
    // A move over a child is no leave.
    const child = zone().querySelector<HTMLElement>('.child');
    if (!child) throw new Error('No child.');
    child.dispatchEvent(drag('dragenter', [photo]));
    child.dispatchEvent(drag('dragleave', [photo]));
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(true);
    zone().dispatchEvent(drag('dragleave', [photo]));
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    zone().dispatchEvent(drag('dragenter', [photo]));
    zone().dispatchEvent(drag('drop', [photo]));
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(false);
  });

  it('prevents dragover and drop, gives the drop effect copy, and adds the dropped files', async () => {
    const changes: string[][] = [];
    const { files, props } = bound();
    mountView(() =>
      zoneUpload({
        ...props(),
        multiple: true,
        'onUpdate:modelValue': (next: File[]) => {
          changes.push(namesOf(next));
          files.value = next;
        },
      }),
    );
    const photo = makeFile('a.png', 'image/png');
    const over = drag('dragover', [photo]);
    zone().dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe('copy');
    const drop = drag('drop', [photo, makeFile('b.png', 'image/png')]);
    zone().dispatchEvent(drop);
    await nextTick();
    expect(drop.defaultPrevented).toBe(true);
    expect(changes).toEqual([['a.png', 'b.png']]);
    expect(namesOf(inputOf().files)).toEqual(['a.png', 'b.png']);
  });

  it('sets data-drag-reject only when it is certain that no dragged file fits accept', async () => {
    mountView(() => zoneUpload({ accept: 'image/*' }));
    zone().dispatchEvent(drag('dragenter', [makeFile('a.pdf', 'application/pdf')]));
    await nextTick();
    expect(zone().hasAttribute('data-drag-reject')).toBe(true);
    zone().dispatchEvent(drag('dragend'));
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    zone().dispatchEvent(drag('dragenter', [makeFile('a.png', 'image/png')]));
    await nextTick();
    expect(zone().hasAttribute('data-drag-reject')).toBe(false);
  });

  it('ignores a drag without files', async () => {
    mountView(() => zoneUpload());
    const over = drag('dragover', [], false);
    zone().dispatchEvent(drag('dragenter', [], false));
    zone().dispatchEvent(over);
    await nextTick();
    expect(zone().hasAttribute('data-dragging')).toBe(false);
    expect(over.defaultPrevented).toBe(false);
  });

  it('refuses a drop on a disabled or read-only root: effect none, prevented, nothing added', async () => {
    for (const state of [{ disabled: true }, { readonly: true }]) {
      const changes: unknown[] = [];
      mountView(() => zoneUpload({ ...state, 'onUpdate:modelValue': (n: unknown) => changes.push(n) }));
      const over = drag('dragover', [makeFile('a.txt')]);
      zone().dispatchEvent(drag('dragenter', [makeFile('a.txt')]));
      zone().dispatchEvent(over);
      const drop = drag('drop', [makeFile('a.txt')]);
      zone().dispatchEvent(drop);
      await nextTick();
      expect(zone().hasAttribute('data-dragging')).toBe(false);
      expect(over.defaultPrevented).toBe(true);
      expect(over.dataTransfer.dropEffect).toBe('none');
      expect(drop.defaultPrevented).toBe(true);
      expect(changes).toEqual([]);
      expect(zone().hasAttribute(state.disabled ? 'data-disabled' : 'data-readonly')).toBe(true);
      cleanup();
    }
  });

  it('removes its listeners when it unmounts', () => {
    mountView(() => zoneUpload());
    const element = zone();
    const remove = vi.spyOn(element, 'removeEventListener');
    cleanup();
    expect(remove).toHaveBeenCalled();
  });

  it('adds nothing when a @drop of the consumer prevents the default', async () => {
    const changes: unknown[] = [];
    const rejects: unknown[] = [];
    mountView(() =>
      upload(
        {
          'onUpdate:modelValue': (next: unknown) => changes.push(next),
          onReject: (list: unknown) => rejects.push(list),
        },
        () => [
          h(FileUploadDropzone, {
            'data-testid': 'zone',
            onDrop: (event: Event) => {
              event.preventDefault();
            },
          }),
        ],
      ),
    );
    zone().dispatchEvent(drag('dragenter', [makeFile('a.txt')]));
    zone().dispatchEvent(drag('drop', [makeFile('a.txt')]));
    await nextTick();
    expect(changes).toEqual([]);
    expect(rejects).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual([]);
    expect(zone().hasAttribute('data-dragging')).toBe(false);
  });
});
