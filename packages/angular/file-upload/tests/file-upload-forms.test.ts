import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFileUpload, CckFileUploadImports, type FileUploadChangeDetails } from '../index';
import { installFileInputStub, makeFile, must } from './file-input-stub';

const user = userEvent.setup({ applyAccept: false });
/** Resets the form and runs the task the control reads the reset in. */
const resetForm = (form: HTMLFormElement): void => {
  vi.useFakeTimers();
  form.reset();
  vi.runAllTimers();
  vi.useRealTimers();
};
const inputOf = (container: Element): HTMLInputElement =>
  must(container.querySelector<HTMLInputElement>('input[type="file"]'));
const rootOf = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-file-upload'));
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

describe('File upload in a real form', () => {
  const template = `<form (submit)="$event.preventDefault()">
    <cck-file-upload aria-label="Files" name="docs" multiple [(value)]="files" (valueChangeDetails)="onChange($event)" (rejected)="onRejected($event)" />
  </form>`;
  const setup = async () => {
    const files = signal<readonly File[]>([]);
    const seen: FileUploadChangeDetails[] = [];
    const rendered = await render(template, {
      imports: [...CckFileUploadImports],
      componentProperties: {
        files,
        onChange: (event: FileUploadChangeDetails) => seen.push(event),
        onRejected: vi.fn(),
      },
    });
    return { ...rendered, files, seen };
  };

  it('holds the picked files in the native input of the name', async () => {
    const { container } = await setup();
    await user.upload(inputOf(container), [makeFile('a.txt'), makeFile('b.txt')]);
    expect(inputOf(container).name).toBe('docs');
    expect(namesOf(inputOf(container))).toEqual(['a.txt', 'b.txt']);
  });

  it('empties the value on a form reset and reports form-reset once', async () => {
    const { container, files, seen } = await setup();
    await user.upload(inputOf(container), [makeFile('a.txt')]);
    expect(seen).toHaveLength(1);
    resetForm(must(container.querySelector('form')));
    expect(files()).toEqual([]);
    expect(seen).toHaveLength(2);
    expect(seen[1]).toMatchObject({ value: [], reason: 'form-reset' });
    expect(seen[1]?.event?.type).toBe('reset');
    expect(inputOf(container).files?.length).toBe(0);
    resetForm(must(container.querySelector('form')));
    expect(seen).toHaveLength(2);
  });

  it('reports nothing for a write of the parent, and writes the input after each one', async () => {
    const { container, files, seen, fixture } = await setup();
    const [a, b] = [makeFile('a.txt'), makeFile('b.txt')];
    await user.upload(inputOf(container), [a, b]);
    expect(seen).toHaveLength(1);
    files.set([b]);
    await fixture.whenStable();
    expect(namesOf(inputOf(container))).toEqual(['b.txt']);
    files.set([]);
    await fixture.whenStable();
    expect(namesOf(inputOf(container))).toEqual([]);
    expect(seen).toHaveLength(1);
    expect(rootOf(container).hasAttribute('data-filled')).toBe(false);
  });

  it('shows data-touched when the focus leaves the root and data-dirty after the first pick', async () => {
    const { container } = await setup();
    const root = rootOf(container);
    expect(root.hasAttribute('data-touched')).toBe(false);
    expect(root.hasAttribute('data-dirty')).toBe(false);
    fireEvent.focusIn(root);
    expect(root.hasAttribute('data-focused')).toBe(true);
    fireEvent.focusOut(root, { relatedTarget: null });
    expect(root.hasAttribute('data-touched')).toBe(true);
    expect(root.hasAttribute('data-focused')).toBe(false);
    expect(root.hasAttribute('data-dirty')).toBe(false);
    await user.upload(inputOf(container), makeFile('a.txt'));
    expect(root.hasAttribute('data-dirty')).toBe(true);
  });
});

describe('File upload in a Form field', () => {
  it('is labelled by the Label and described by the Hint and the FieldError', async () => {
    const { container } = await render(
      `<cck-form-field id="docs">
        <label cckLabel>Documents</label>
        <cck-file-upload [invalid]="true" touched />
        <cck-hint>Up to 1 MB.</cck-hint>
        <cck-field-error>Too big.</cck-field-error>
      </cck-form-field>`,
      {
        imports: [
          ...CckFileUploadImports,
          ...CckFormFieldImports,
          ...CckLabelImports,
          ...CckHintImports,
          ...CckFieldErrorImports,
        ],
      },
    );
    const root = rootOf(container);
    const label = must(container.querySelector('label'));
    expect(label.id).not.toBe('');
    expect(root.getAttribute('aria-labelledby')).toContain(label.id);
    const described = (root.getAttribute('aria-describedby') ?? '').split(' ');
    expect(described).toContain(must(container.querySelector('cck-hint')).id);
    expect(described).toContain(must(container.querySelector('cck-field-error')).id);
  });

  it.each(['.cck-form-field__input-wrapper', '.child'])(
    'focuses the trigger on a press on the empty space of the field (%s), and keeps its focus on the next press',
    async (space) => {
      const onTouch = vi.fn();
      const { container } = await render(
        `<cck-form-field>
          <cck-file-upload aria-label="Files" (touch)="onTouch()">
            <cck-file-upload-dropzone><span class="child">Drop here</span><button cckFileUploadTrigger>Choose</button></cck-file-upload-dropzone>
          </cck-file-upload>
        </cck-form-field>`,
        { imports: [...CckFileUploadImports, ...CckFormFieldImports], componentProperties: { onTouch } },
      );
      const click = vi.spyOn(inputOf(container), 'click').mockImplementation(() => undefined);
      const pressed = must(container.querySelector<HTMLElement>(space));
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      expect(onTouch).not.toHaveBeenCalled();
      expect(click).not.toHaveBeenCalled();
    },
  );
});

describe('Validation of an empty required list', () => {
  it('shows data-invalid while required and empty, and not after a pick', async () => {
    const { container } = await render(`<cck-file-upload aria-label="Files" required />`, {
      imports: [...CckFileUploadImports],
    });
    expect(rootOf(container).hasAttribute('data-invalid')).toBe(true);
    await user.upload(inputOf(container), makeFile('a.txt'));
    expect(rootOf(container).hasAttribute('data-invalid')).toBe(false);
  });

  it('fails Validators.required of a reactive control while empty and passes after a pick', async () => {
    const control = new FormControl<readonly File[] | null>([], (control) => Validators.required(control));
    const { container, fixture } = await render(`<cck-file-upload aria-label="Files" [formControl]="control" />`, {
      imports: [...CckFileUploadImports, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(control.invalid).toBe(true);
    await user.upload(inputOf(container), makeFile('a.txt'));
    await fixture.whenStable();
    expect(control.value?.map((file) => file.name)).toEqual(['a.txt']);
    expect(control.invalid).toBe(false);
    control.reset();
    await fixture.whenStable();
    expect(control.invalid).toBe(true);
    expect(inputOf(container).files?.length).toBe(0);
  });

  describe('with Signal Forms and required() alone', () => {
    let sent = 0;
    interface Model {
      readonly files: readonly File[];
    }
    @Component({
      imports: [CckFileUpload, FormField, FormRoot],
      template: `
        <form [formRoot]="f">
          <cck-file-upload aria-label="Files" [formField]="f.files" />
          <button type="submit">send</button>
          <button type="button" (click)="f().reset()">reset</button>
          <button type="button" (click)="clear()">clear</button>
        </form>
      `,
    })
    class Host {
      readonly state = signal<Model>({ files: [] });
      readonly f = form(
        this.state,
        (path) => {
          required(path.files);
        },
        {
          submission: {
            action: () => {
              sent += 1;
              return Promise.resolve(undefined);
            },
          },
        },
      );
      clear(): void {
        this.state.set({ files: [] });
      }
    }

    it('reports one required error until a file is picked, and blocks the action while empty', async () => {
      sent = 0;
      const { container, fixture } = await render(Host);
      const field = fixture.componentInstance.f.files;
      const read = (): [boolean, string[]] => {
        fixture.detectChanges();
        return [
          field().invalid(),
          field()
            .errors()
            .map((error) => error.kind),
        ];
      };
      expect(read()).toEqual([true, ['required']]);
      await user.click(screen.getByRole('button', { name: 'send' }));
      expect(sent).toBe(0);
      await user.upload(inputOf(container), makeFile('a.txt'));
      expect(read()).toEqual([false, []]);
      await user.click(screen.getByRole('button', { name: 'send' }));
      expect(sent).toBe(1);
      await user.click(screen.getByRole('button', { name: 'clear' }));
      expect(read()).toEqual([true, ['required']]);
      await user.upload(inputOf(container), makeFile('b.txt'));
      expect(read()).toEqual([false, []]);
      await user.click(screen.getByRole('button', { name: 'clear' }));
      await user.click(screen.getByRole('button', { name: 'reset' }));
      expect(read()).toEqual([true, ['required']]);
      await user.click(screen.getByRole('button', { name: 'send' }));
      expect(sent).toBe(1);
      expect(inputOf(container).files?.length).toBe(0);
    });
  });
});
