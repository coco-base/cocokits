import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckButton } from '@cocokits/angular/button';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFileUpload, CckFileUploadImports } from '../index';
import { fileList, installFileInputStub, makeFile, must } from './file-input-stub';

const user = userEvent.setup({ applyAccept: false });
const imports = [...CckFileUploadImports, CckButton];
const rootOf = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-file-upload'));
const inputOf = (container: Element): HTMLInputElement =>
  must(container.querySelector<HTMLInputElement>('input[type="file"]'));
const namesOf = (input: HTMLInputElement): string[] => [...(input.files ?? [])].map((file) => file.name);

let stub: { restore(): void };
beforeEach(() => {
  stub = installFileInputStub();
});
afterEach(() => {
  stub.restore();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A root with a signal value that holds `held`, and spies for both outputs. */
const setup = async (attributes = '') => {
  const files = signal<readonly File[]>([makeFile('held.txt')]);
  const disabled = signal(false);
  const readOnly = signal(false);
  const onChange = vi.fn();
  const onRejected = vi.fn();
  const rendered = await render(
    `<cck-file-upload aria-label="Files" ${attributes} [(value)]="files" [disabled]="disabled()"
        [readonly]="readOnly()" (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)" />`,
    { imports, componentProperties: { files, disabled, readOnly, onChange, onRejected } },
  );
  await rendered.fixture.whenStable();
  return { ...rendered, files, disabled, readOnly, onChange, onRejected };
};

describe('A cancelled dialog', () => {
  it.each([
    { attributes: '', held: 'keeps its files', emptied: false },
    { attributes: '', held: 'was emptied', emptied: true },
    { attributes: 'multiple', held: 'keeps its files', emptied: false },
    { attributes: 'multiple', held: 'was emptied', emptied: true },
  ])('writes the value back and reports nothing ($attributes, the input $held)', async ({ attributes, emptied }) => {
    const { container, files, onChange, onRejected } = await setup(attributes);
    const input = inputOf(container);
    const before = files();
    if (emptied) input.files = fileList();
    fireEvent(input, new Event('cancel'));
    expect(files()).toBe(before);
    expect(namesOf(input)).toEqual(['held.txt']);
    expect(onChange).not.toHaveBeenCalled();
    expect(onRejected).not.toHaveBeenCalled();
  });
});

describe('A pick that arrives after the root got locked', () => {
  it.each([{ fact: 'disabled' as const }, { fact: 'readOnly' as const }])(
    'adds nothing, reports nothing and writes the value back ($fact)',
    async (row) => {
      const context = await setup('accept="text/plain"');
      const { container, files, fixture, onChange, onRejected } = context;
      const before = files();
      context[row.fact].set(true);
      await fixture.whenStable();
      const picked = [makeFile('new.txt'), makeFile('bad.png', 'image/png')];
      fireEvent.change(inputOf(container), { target: { files: fileList(picked) } });
      expect(files()).toBe(before);
      expect(namesOf(inputOf(container))).toEqual(['held.txt']);
      expect(onChange).not.toHaveBeenCalled();
      expect(onRejected).not.toHaveBeenCalled();
    },
  );
});

describe('The trigger', () => {
  const buttons = [
    { name: 'a plain button', attributes: '' },
    { name: 'a cckButton', attributes: 'cckButton' },
  ];

  const renderTrigger = async (attributes: string, handler = '') => {
    const rendered = await render(
      `<cck-file-upload aria-label="Files">
        <button type="button" ${attributes} cckFileUploadTrigger ${handler}>Choose</button>
      </cck-file-upload>`,
      { imports },
    );
    const click = vi.spyOn(inputOf(rendered.container), 'click').mockImplementation(() => undefined);
    return { ...rendered, click };
  };

  it.each(buttons)('opens nothing when a consumer click handler prevents the default, on $name', async (row) => {
    const { click } = await renderTrigger(row.attributes, '(click)="$event.preventDefault()"');
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(click).not.toHaveBeenCalled();
  });

  it.each(buttons)('opens once on a click without a consumer handler, on $name', async (row) => {
    const { click } = await renderTrigger(row.attributes);
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  // A click made before hydration reaches only the `host` listener; Angular marks the replayed event with phase 101.
  it.each([
    { name: 'opens the dialog', prevent: false, calls: 1 },
    { name: 'opens nothing when a listener prevented it', prevent: true, calls: 0 },
  ])('a replayed click $name', async ({ prevent, calls }) => {
    const { fixture, click } = await renderTrigger('');
    const event = new MouseEvent('click', { cancelable: true });
    Object.defineProperty(event, 'eventPhase', { value: 101 });
    if (prevent) event.preventDefault();
    fixture.debugElement.query(By.css('button')).triggerEventHandler('click', event);
    await Promise.resolve();
    expect(click).toHaveBeenCalledTimes(calls);
  });
});

describe('Invalid follows the facts', () => {
  const block = async () => {
    const required = signal(true);
    const control = new FormControl<readonly File[]>([]);
    const rendered = await render(
      `<form><cck-file-upload aria-label="Files" [required]="required()" [formControl]="control">
        <button type="button" cckFileUploadTrigger>Choose</button>
      </cck-file-upload></form>`,
      { imports: [...imports, ReactiveFormsModule], componentProperties: { required, control } },
    );
    vi.useFakeTimers();
    inputOf(rendered.container).dispatchEvent(new Event('invalid'));
    vi.runAllTimers();
    vi.useRealTimers();
    await rendered.fixture.whenStable();
    expect(rootOf(rendered.container).hasAttribute('data-submitted')).toBe(true);
    return { ...rendered, required, control };
  };

  it('drops data-invalid and keeps data-submitted when required turns off after a blocked submit', async () => {
    const { container, fixture, required } = await block();
    required.set(false);
    await fixture.whenStable();
    expect(rootOf(container).hasAttribute('data-invalid')).toBe(false);
    expect(rootOf(container).hasAttribute('data-submitted')).toBe(true);
  });

  type Blocked = Awaited<ReturnType<typeof block>>;
  it.each([
    {
      name: 'a native form reset',
      reset: ({ container }: Blocked) => {
        vi.useFakeTimers();
        must(container.querySelector('form')).reset();
        vi.runAllTimers();
        vi.useRealTimers();
      },
    },
    {
      name: 'reset()',
      reset: ({ fixture }: Blocked) => {
        const root = fixture.debugElement.query(By.directive(CckFileUpload));
        (root.componentInstance as CckFileUpload).reset();
      },
    },
    {
      name: 'a reset of the bound control',
      reset: ({ control }: Blocked) => {
        control.reset([]);
      },
    },
  ])('clears the blocked submit of an already empty list on $name', async (row) => {
    const context = await block();
    row.reset(context);
    await context.fixture.whenStable();
    expect(rootOf(context.container).hasAttribute('data-submitted')).toBe(false);
  });
});

describe('Consumer and form cases', () => {
  it('adds nothing when a consumer drop handler prevents the default', async () => {
    const files = signal<readonly File[]>([]);
    const { container } = await render(
      `<cck-file-upload aria-label="Files" [(value)]="files">
        <cck-file-upload-dropzone (drop)="$event.preventDefault()">Drop</cck-file-upload-dropzone>
      </cck-file-upload>`,
      { imports, componentProperties: { files } },
    );
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', {
      value: { types: ['Files'], files: fileList([makeFile('a.txt')]) },
    });
    must(container.querySelector('cck-file-upload-dropzone')).dispatchEvent(drop);
    expect(files()).toEqual([]);
  });

  it.each([
    { attributes: '', entry: true },
    { attributes: 'disabled', entry: false },
  ])('has a FormData entry: $entry ($attributes)', async ({ attributes, entry }) => {
    const { container } = await render(
      `<form><cck-file-upload aria-label="Files" name="docs" ${attributes} /></form>`,
      {
        imports,
      },
    );
    expect(new FormData(must(container.querySelector('form'))).has('docs')).toBe(entry);
  });

  it('belongs to the form of its form input, whose reset empties the value', async () => {
    const files = signal<readonly File[]>([]);
    const { container, fixture } = await render(
      `<form id="other"></form><cck-file-upload aria-label="Files" form="other" [(value)]="files" />`,
      { imports, componentProperties: { files } },
    );
    const owner = must(container.querySelector('form'));
    expect(inputOf(container).form).toBe(owner);
    await user.upload(inputOf(container), makeFile('a.txt'));
    vi.useFakeTimers();
    owner.reset();
    vi.runAllTimers();
    vi.useRealTimers();
    await fixture.whenStable();
    expect(files()).toEqual([]);
    expect(inputOf(container).files?.length).toBe(0);
  });
});
