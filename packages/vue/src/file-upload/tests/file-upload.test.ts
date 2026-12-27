// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../../button';
import { FormField } from '../../form-field';
import { mountView } from '../../internal/tests/mount-helpers';
import { FileUploadDropzone, FileUploadRoot, FileUploadTrigger } from '../index';
import { installFileInputStub, makeFile } from './file-input-stub';
import { bound, field, inputOf, namesOf, nextFrame, nextTask, rootOf, upload, zoneUpload } from './fixtures';

const user = userEvent.setup({ applyAccept: false, delay: null });

let stub: { restore(): void };
beforeEach(() => {
  vi.useFakeTimers();
  stub = installFileInputStub();
});
afterEach(() => {
  cleanup();
  stub.restore();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('File upload parts', () => {
  it('renders the root as a group with the classes, the facts and the hidden input after the content', () => {
    mountView(() =>
      upload({ id: 'up', name: 'docs', required: true, multiple: true, accept: 'image/*', disabled: true }),
    );
    const root = rootOf();
    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('cck-file-upload');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Files');
    expect(root.id).toBe('up');
    for (const name of ['data-disabled', 'data-required', 'data-invalid'])
      expect(root.hasAttribute(name), name).toBe(true);
    for (const name of ['data-filled', 'name', 'accept', 'multiple', 'required', 'disabled']) {
      expect(root.hasAttribute(name), name).toBe(false);
    }
    const input = inputOf();
    expect(root.lastElementChild).toBe(input);
    expect(input.className).toBe('cck-file-upload__input');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('style')).toContain('clip');
    expect(input.getAttribute('name')).toBe('docs');
    expect(input.getAttribute('accept')).toBe('image/*');
    for (const name of ['required', 'disabled', 'multiple']) expect(input.hasAttribute(name), name).toBe(true);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(trigger.className).toBe('cck-file-upload__trigger');
    expect(trigger.getAttribute('type')).toBe('button');
    expect(trigger.hasAttribute('disabled')).toBe(true);
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
  });

  it('merges the root onto the child with asChild and puts the input after the child content', () => {
    mountView(() =>
      h(FileUploadRoot, { asChild: true, 'aria-label': 'Files' }, () => h('section', { class: 'mine' }, 'Hello')),
    );
    const root = rootOf();
    expect(root.tagName).toBe('SECTION');
    expect(root.classList.contains('mine')).toBe(true);
    expect(root.textContent).toBe('Hello');
    expect(root.lastElementChild).toBe(inputOf());
  });

  it('renders another element with as', () => {
    mountView(() => h(FileUploadRoot, { as: 'section', 'aria-label': 'Files' }));
    expect(rootOf().tagName).toBe('SECTION');
  });

  it('throws for a trigger outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => mountView(() => h(FileUploadTrigger))).toThrow(
      '<FileUploadTrigger> must be used inside <FileUploadRoot>',
    );
  });
});

describe('File upload picking', () => {
  it('adds the fitting file, reports the change then the refusal, and keeps only the fitting file in the input', async () => {
    const order: string[] = [];
    const small = makeFile('small.txt', 'text/plain', 3);
    const large = makeFile('large.txt', 'text/plain', 100);
    const { files, props } = bound();
    mountView(() =>
      upload({
        ...props(),
        multiple: true,
        maxSize: 10,
        'onUpdate:modelValue': (next: File[]) => {
          order.push('change');
          files.value = next;
        },
        onReject: (list: { file: File; reasons: string[] }[]) => {
          order.push(`reject:${list.map((r) => `${r.file.name}:${r.reasons.join()}`).join()}`);
        },
      }),
    );
    await user.upload(inputOf(), [small, large]);
    await nextTask();
    expect(order).toEqual(['change', 'reject:large.txt:size']);
    expect(namesOf(files.value)).toEqual(['small.txt']);
    expect(namesOf(inputOf().files)).toEqual(['small.txt']);
    expect(rootOf().hasAttribute('data-filled')).toBe(true);
    expect(rootOf().hasAttribute('data-dirty')).toBe(true);
  });

  it('keeps its own list when v-model is not bound, and replaces it without multiple', async () => {
    const changes: string[][] = [];
    mountView(() => upload({ 'onUpdate:modelValue': (next: File[]) => changes.push(namesOf(next)) }));
    await user.upload(inputOf(), makeFile('a.txt'));
    await user.upload(inputOf(), makeFile('b.txt'));
    expect(changes).toEqual([['a.txt'], ['b.txt']]);
    expect(namesOf(inputOf().files)).toEqual(['b.txt']);
  });

  it('does not report anything for a pick with no file, and writes the input again from the value', async () => {
    const changes: unknown[] = [];
    const rejects: unknown[] = [];
    const { props } = bound([makeFile('a.txt')]);
    mountView(() =>
      upload({
        ...props(),
        onReject: (list: unknown) => rejects.push(list),
        'onUpdate:modelValue': (n: unknown) => changes.push(n),
      }),
    );
    await nextTask();
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
    inputOf().files = Object.assign([], { item: () => null });
    await fireEvent(inputOf(), new Event('cancel'));
    await nextTask();
    expect(changes).toEqual([]);
    expect(rejects).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
  });

  it('adds files after the current ones with multiple and maxFiles, refusing the rest as count', async () => {
    const rejects: { reasons: string[] }[][] = [];
    const { files, props } = bound([makeFile('one.txt')]);
    mountView(() =>
      upload({
        ...props(),
        multiple: true,
        maxFiles: 2,
        onReject: (list: { reasons: string[] }[]) => rejects.push(list),
      }),
    );
    await user.upload(inputOf(), [makeFile('two.txt'), makeFile('three.txt')]);
    expect(namesOf(files.value)).toEqual(['one.txt', 'two.txt']);
    expect(rejects[0]?.map((r) => r.reasons)).toEqual([['count']]);
  });
});

describe('File upload value and form', () => {
  it('writes a value the parent sets into the input and reports nothing', async () => {
    const changes: unknown[] = [];
    const { files, props } = bound([makeFile('a.txt'), makeFile('b.txt')]);
    mountView(() =>
      upload({
        ...props(),
        multiple: true,
        'onUpdate:modelValue': (n: File[]) => {
          changes.push(n);
          files.value = n;
        },
      }),
    );
    await nextTask();
    expect(namesOf(inputOf().files)).toEqual(['a.txt', 'b.txt']);
    files.value = files.value.slice(0, 1);
    await nextTask();
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
    files.value = [];
    await nextTask();
    expect(namesOf(inputOf().files)).toEqual([]);
    expect(rootOf().hasAttribute('data-filled')).toBe(false);
    expect(changes).toEqual([]);
  });

  it('empties the value on a form reset and reports it once', async () => {
    const changes: File[][] = [];
    const { files, props } = bound();
    mountView(() =>
      h('form', null, [
        upload({
          ...props(),
          'onUpdate:modelValue': (n: File[]) => {
            changes.push(n);
            files.value = n;
          },
        }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.upload(inputOf(), makeFile('a.txt'));
    expect(changes).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await nextTask();
    expect(changes).toHaveLength(2);
    expect(changes[1]).toEqual([]);
    expect(inputOf().files?.length).toBe(0);
    expect(rootOf().hasAttribute('data-dirty')).toBe(false);
  });

  it('shows data-touched when the focus leaves the root and data-dirty after the first pick', async () => {
    mountView(() => [upload(), h('button', 'Outside')]);
    expect(rootOf().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Choose' }));
    expect(rootOf().hasAttribute('data-focused')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(rootOf().hasAttribute('data-touched')).toBe(true);
    expect(rootOf().hasAttribute('data-dirty')).toBe(false);
    await user.upload(inputOf(), makeFile('a.txt'));
    expect(rootOf().hasAttribute('data-dirty')).toBe(true);
  });

  // jsdom checks `required` against its own file list, which a test cannot fill; the valid case is proven in a real browser.
  it('makes the native input required: the form is invalid while empty', () => {
    let form: HTMLFormElement | null = null;
    mountView(() =>
      h('form', { ref: (el: unknown) => (form = el as HTMLFormElement | null) }, [
        upload({ required: true, name: 'f' }),
      ]),
    );
    expect(form).not.toBeNull();
    expect((form as unknown as HTMLFormElement).checkValidity()).toBe(false);
    expect(inputOf().required).toBe(true);
  });

  it('names the group by the Label of its field and describes it by the hint', async () => {
    mountView(() => field({}, { required: true }));
    await nextTask();
    const root = rootOf();
    const label = document.querySelector('label');
    expect(label?.id).toBeTruthy();
    expect(root.getAttribute('aria-labelledby')).toBe(label?.id);
    const hint = document.querySelector('.cck-hint');
    expect(root.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(document.querySelector('.cck-form-field')?.hasAttribute('data-required')).toBe(true);
  });

  it.each(['.cck-form-field__input-wrapper', '.child'])(
    'focuses the trigger on a press on the empty space of the field (%s), and keeps its focus on the next press',
    async (space) => {
      const onBlur = vi.fn();
      mountView(() => h(FormField, null, { default: () => zoneUpload({ onBlur }) }));
      await nextFrame();
      const click = vi.spyOn(inputOf(), 'click').mockImplementation(() => undefined);
      const pressed = document.querySelector<HTMLElement>(space) ?? document.body;
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      await user.click(pressed);
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose' }));
      expect(onBlur).not.toHaveBeenCalled();
      expect(click).not.toHaveBeenCalled();
    },
  );
});

describe('File upload trigger', () => {
  it('composes onto the Button of the author with asChild and still opens the dialog', async () => {
    mountView(() => upload({}, () => [h(FileUploadTrigger, { asChild: true }, () => h(Button, null, () => 'Browse'))]));
    const click = vi.spyOn(inputOf(), 'click').mockImplementation(() => undefined);
    // Vue skips a listener attached at the time the event started, so the frozen clock has to move after the mount.
    await nextFrame();
    const trigger = screen.getByRole('button', { name: 'Browse' });
    expect(trigger.classList.contains('cck-file-upload__trigger')).toBe(true);
    expect(trigger.classList.contains('cck-button')).toBe(true);
    await user.click(trigger);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('opens the dialog of the input on a click, Enter and Space', async () => {
    mountView(() => upload());
    const click = vi.spyOn(inputOf(), 'click').mockImplementation(() => undefined);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    await user.click(trigger);
    expect(click).toHaveBeenCalledTimes(1);
    trigger.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(click).toHaveBeenCalledTimes(3);
  });

  it('is natively disabled for a disabled root, and keeps the focus but opens nothing when read-only', async () => {
    mountView(() => [upload({ disabled: true }), upload({ readonly: true, 'aria-label': 'Read only' })]);
    const [disabled, readonly] = screen.getAllByRole<HTMLButtonElement>('button');
    expect(disabled.disabled).toBe(true);
    expect(readonly.disabled).toBe(false);
    expect(readonly.getAttribute('aria-disabled')).toBe('true');
    expect(readonly.hasAttribute('data-readonly')).toBe(true);
    const [, second] = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
    const click = vi.spyOn(second, 'click');
    await user.click(readonly);
    expect(click).not.toHaveBeenCalled();
  });

  it.each([
    { lock: 'disabled', props: { disabled: true }, tabIndex: -1 },
    { lock: 'read-only', props: { readonly: true }, tabIndex: 0 },
  ])('has aria-disabled as another element and opens nothing while $lock', async ({ props, tabIndex }) => {
    mountView(() => upload(props, () => [h(FileUploadTrigger, { as: 'div' }, () => 'Choose')]));
    const click = vi.spyOn(inputOf(), 'click').mockImplementation(() => undefined);
    const trigger = screen.getByRole('button', { name: 'Choose' });
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('disabled')).toBe(false);
    expect(trigger.tabIndex).toBe(tabIndex);
    trigger.focus();
    await user.keyboard('{Enter} ');
    await user.click(trigger);
    expect(click).not.toHaveBeenCalled();
  });

  it('shows data-invalid and moves the focus to the first enabled trigger when native validation fails', async () => {
    mountView(() => upload({ required: true }));
    const trigger = screen.getByRole('button', { name: 'Choose' });
    inputOf().dispatchEvent(new Event('invalid', { cancelable: true }));
    await nextTask();
    expect(document.activeElement).toBe(trigger);
    expect(rootOf().hasAttribute('data-invalid')).toBe(true);
    expect(rootOf().hasAttribute('data-submitted')).toBe(true);
  });
});

describe('File upload development warnings', () => {
  it('warns once for a root nothing names, and not for a named root with a trigger', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => h(FileUploadRoot, null, () => h(FileUploadTrigger, null, () => 'Choose')));
    await nextFrame();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('has no name');
    cleanup();
    warn.mockClear();
    mountView(() => upload());
    await nextFrame();
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once for a root with a dropzone and no trigger', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => upload({}, () => [h(FileUploadDropzone, null, () => 'Drop')]));
    await nextFrame();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('no trigger');
  });
});
