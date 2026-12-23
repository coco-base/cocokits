import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckConfig } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFileUploadImports, provideCckFileUploadConfig, type FileUploadChangeDetails } from '../index';
import { fileList, installFileInputStub, makeFile, must } from './file-input-stub';

const user = userEvent.setup({ applyAccept: false });
const imports = [...CckFileUploadImports];

const rootOf = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-file-upload'));
const inputOf = (container: Element): HTMLInputElement =>
  must(container.querySelector<HTMLInputElement>('input[type="file"]'));
const namesOf = (list: FileList | null): string[] => [...(list ?? [])].map((file) => file.name);

let stub: { restore(): void };
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  stub.restore();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('File upload parts', () => {
  it('renders the root as a group with the classes, the facts and the hidden input after the content', async () => {
    const { container } = await render(
      `<cck-file-upload aria-label="Files" id="up" name="docs" required multiple accept="image/*" disabled>
        <cck-file-upload-dropzone>Drop<button type="button" cckFileUploadTrigger>Choose</button></cck-file-upload-dropzone>
      </cck-file-upload>`,
      { imports },
    );
    const root = rootOf(container);
    expect(root.tagName).toBe('CCK-FILE-UPLOAD');
    expect(root.className).toBe('cck-file-upload');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Files');
    expect(root.id).toBe('up');
    for (const name of ['data-disabled', 'data-required', 'data-invalid'])
      expect(root.hasAttribute(name), name).toBe(true);
    for (const name of ['data-filled', 'data-dragging', 'name', 'accept', 'multiple', 'required', 'disabled']) {
      expect(root.hasAttribute(name), name).toBe(false);
    }
    const input = inputOf(container);
    expect(input.parentElement).toBe(root);
    expect(root.lastElementChild).toBe(input);
    expect(input.className).toBe('cck-file-upload__input');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('style')).toContain('clip');
    expect(input.getAttribute('name')).toBe('docs');
    expect(input.getAttribute('accept')).toBe('image/*');
    for (const name of ['required', 'disabled', 'multiple']) expect(input.hasAttribute(name), name).toBe(true);
    const zone = must(container.querySelector('cck-file-upload-dropzone'));
    expect(zone.className).toBe('cck-file-upload__dropzone');
    expect(zone.hasAttribute('role')).toBe(false);
    expect(zone.getAttribute('data-disabled')).toBe('');
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(trigger.className).toBe('cck-file-upload__trigger');
    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.hasAttribute('disabled')).toBe(true);
    expect(trigger.getAttribute('data-disabled')).toBe('');
  });

  it('throws for a trigger or a dropzone outside a root', async () => {
    await expect(render(`<button cckFileUploadTrigger>x</button>`, { imports })).rejects.toThrow();
    await expect(render(`<cck-file-upload-dropzone />`, { imports })).rejects.toThrow();
  });
});

describe('Adding files by a pick', () => {
  it('adds the fitting file, reports the change then the rejection, and keeps only that file in the input', async () => {
    const order: string[] = [];
    const details: FileUploadChangeDetails[] = [];
    const rejections: unknown[] = [];
    const { container } = await render(
      `<cck-file-upload aria-label="Files" multiple [maxSize]="10" (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)" />`,
      {
        imports,
        componentProperties: {
          onChange: (event: FileUploadChangeDetails) => {
            order.push('change');
            details.push(event);
          },
          onRejected: (event: unknown) => {
            order.push('reject');
            rejections.push(event);
          },
        },
      },
    );
    const small = makeFile('small.txt', 'text/plain', 3);
    const big = makeFile('big.txt', 'text/plain', 99);
    await user.upload(inputOf(container), [small, big]);
    expect(order).toEqual(['change', 'reject']);
    expect(details[0]?.value).toEqual([small]);
    expect(details[0]?.reason).toBe('pick');
    expect(details[0]?.event?.type).toBe('change');
    expect(rejections[0]).toEqual([{ file: big, reasons: ['size'] }]);
    expect(namesOf(inputOf(container).files)).toEqual(['small.txt']);
    expect(rootOf(container).hasAttribute('data-filled')).toBe(true);
    expect(rootOf(container).hasAttribute('data-dirty')).toBe(true);
  });

  it('replaces the value without multiple and refuses the extra files with the reason count', async () => {
    const rejections: { reasons: string[] }[][] = [];
    const files = signal<readonly File[]>([]);
    const { container } = await render(
      `<cck-file-upload aria-label="Files" [(value)]="files" (rejected)="onRejected($event)" />`,
      {
        imports,
        componentProperties: {
          files,
          onRejected: (event: { reasons: string[] }[]) => rejections.push(event),
        },
      },
    );
    const [a, b, c] = [makeFile('a.txt'), makeFile('b.txt'), makeFile('c.txt')];
    fireEvent.change(inputOf(container), { target: { files: [a, b, c] } });
    expect(files()).toEqual([a]);
    expect(rejections[0]?.map((r) => r.reasons)).toEqual([['count'], ['count']]);
    await user.upload(inputOf(container), makeFile('d.txt'));
    expect(files().map((file) => file.name)).toEqual(['d.txt']);
  });

  it('adds under multiple and stops at maxFiles', async () => {
    const files = signal<readonly File[]>([]);
    const { container } = await render(
      `<cck-file-upload aria-label="Files" multiple [maxFiles]="3" [(value)]="files" />`,
      { imports, componentProperties: { files } },
    );
    await user.upload(inputOf(container), [makeFile('a'), makeFile('b')]);
    await user.upload(inputOf(container), [makeFile('c'), makeFile('d')]);
    expect(files().map((file) => file.name)).toEqual(['a', 'b', 'c']);
  });

  it('refuses a file of a wrong type and leaves the value alone', async () => {
    const onChange = vi.fn();
    const onRejected = vi.fn();
    const { container } = await render(
      `<cck-file-upload aria-label="Files" accept="image/*,.pdf" (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)" />`,
      { imports, componentProperties: { onChange, onRejected } },
    );
    const text = makeFile('a.txt', 'text/plain');
    await user.upload(inputOf(container), text);
    expect(onChange).not.toHaveBeenCalled();
    expect(onRejected).toHaveBeenCalledWith([{ file: text, reasons: ['type'] }]);
    expect(inputOf(container).files?.length).toBe(0);
    await user.upload(inputOf(container), makeFile('b.PDF', ''));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a dialog closed without a file, and writes the input again from the value', async () => {
    const onChange = vi.fn();
    const onRejected = vi.fn();
    const { container } = await render(
      `<cck-file-upload aria-label="Files" (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)" />`,
      { imports, componentProperties: { onChange, onRejected } },
    );
    const a = makeFile('a.txt');
    await user.upload(inputOf(container), a);
    const input = inputOf(container);
    input.files = fileList(); // the browser emptied it
    fireEvent(input, new Event('cancel'));
    expect(namesOf(input.files)).toEqual(['a.txt']);
    input.files = fileList();
    fireEvent.change(input);
    expect(namesOf(input.files)).toEqual(['a.txt']);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onRejected).not.toHaveBeenCalled();
  });
});

describe('The trigger', () => {
  it('opens the dialog of the input on a click, and names itself by its content', async () => {
    const { container } = await render(
      `<cck-file-upload aria-label="Files"><button type="button" cckFileUploadTrigger>Choose</button></cck-file-upload>`,
      { imports },
    );
    const click = vi.spyOn(inputOf(container), 'click').mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus, has aria-disabled and opens nothing while the root is read-only', async () => {
    const { container } = await render(
      `<cck-file-upload aria-label="Files" readonly><button type="button" cckFileUploadTrigger>Choose</button></cck-file-upload>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Choose' });
    const click = vi.spyOn(inputOf(container), 'click').mockImplementation(() => undefined);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('disabled')).toBe(false);
    expect(trigger.getAttribute('data-readonly')).toBe('');
    trigger.focus();
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    expect(click).not.toHaveBeenCalled();
  });

  it('is natively disabled and opens nothing while the root is disabled', async () => {
    const { container } = await render(
      `<cck-file-upload aria-label="Files" disabled><button type="button" cckFileUploadTrigger>Choose</button></cck-file-upload>`,
      { imports },
    );
    const click = vi.spyOn(inputOf(container), 'click').mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(click).not.toHaveBeenCalled();
  });

  it('moves the focus from the invalid input to the first enabled trigger, now and in the next task', async () => {
    const { container } = await render(
      `<form><cck-file-upload aria-label="Files" required name="f">
        <button type="button" cckFileUploadTrigger>Choose</button>
        <button type="button" cckFileUploadTrigger>Other</button>
      </cck-file-upload></form>`,
      { imports },
    );
    const input = inputOf(container);
    vi.useFakeTimers();
    input.dispatchEvent(new Event('invalid'));
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(document.activeElement).toBe(trigger);
    trigger.blur();
    vi.runAllTimers();
    expect(document.activeElement).toBe(trigger);
    expect(rootOf(container).hasAttribute('data-invalid')).toBe(true);
    expect(rootOf(container).hasAttribute('data-submitted')).toBe(true);
  });
});

describe('Config', () => {
  const accepts = async (template: string, providers: unknown[], file: File): Promise<boolean> => {
    TestBed.resetTestingModule();
    const onRejected = vi.fn();
    const { container } = await render(template, {
      imports,
      providers: providers as never[],
      componentProperties: { onRejected },
    });
    await user.upload(inputOf(container), file);
    return onRejected.mock.calls.length === 0;
  };

  const big = (): File => makeFile('big.txt', 'text/plain', 500);

  it('reads maxSize by instance, then the per-component provider, then the default', async () => {
    const template = (attr: string): string =>
      `<cck-file-upload aria-label="Files" ${attr} (rejected)="onRejected($event)" />`;
    expect(await accepts(template(''), [], big())).toBe(true);
    expect(await accepts(template(''), [provideCckFileUploadConfig({ maxSize: 100 })], big())).toBe(false);
    expect(await accepts(template('[maxSize]="1000"'), [provideCckFileUploadConfig({ maxSize: 100 })], big())).toBe(
      true,
    );
    expect(await accepts(template(''), [provideCckConfig({ fileUpload: { maxSize: 100 } })], big())).toBe(false);
    expect(
      await accepts(
        template(''),
        [provideCckConfig({ fileUpload: { maxSize: 100 } }), provideCckFileUploadConfig({ maxSize: 1000 })],
        big(),
      ),
    ).toBe(true);
  });

  it('reads multiple from the config unless the instance says otherwise', async () => {
    const providers = [provideCckFileUploadConfig({ multiple: true })];
    const one = await render(`<cck-file-upload aria-label="Files" />`, { imports, providers });
    expect(inputOf(one.container).hasAttribute('multiple')).toBe(true);
    TestBed.resetTestingModule();
    const off = await render(`<cck-file-upload aria-label="Files" [multiple]="false" />`, { imports, providers });
    expect(inputOf(off.container).hasAttribute('multiple')).toBe(false);
  });
});

describe('Development warnings', () => {
  it('warns once for a group with no name and once for a dropzone with no trigger', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-file-upload><cck-file-upload-dropzone>Drop</cck-file-upload-dropzone></cck-file-upload>`, {
      imports,
    });
    const texts = warn.mock.calls.map(([text]) => String(text));
    expect(texts.filter((text) => text.includes('has no name'))).toHaveLength(1);
    expect(texts.filter((text) => text.includes('no trigger'))).toHaveLength(1);
  });

  it('does not warn for a named group with a trigger', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(
      `<cck-file-upload aria-label="Files"><cck-file-upload-dropzone><button type="button" cckFileUploadTrigger>Go</button></cck-file-upload-dropzone></cck-file-upload>`,
      { imports },
    );
    expect(warn).not.toHaveBeenCalled();
  });
});
