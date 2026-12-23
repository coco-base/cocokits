import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formFieldIds, type FormFieldControlContext } from '../../form-field';
import {
  FILE_UPLOAD_CONFIG_DEFAULTS,
  checkFiles,
  fileUploadAnatomy,
  fileUploadMeta,
  getFileUploadProps,
  writeInputFiles,
} from '../index';
import { installFileInputStub } from './file-input-stub';

const file = (name: string, type = '', size = 1): File => new File(['x'.repeat(size)], name, { type });
const defined = (part: object): object =>
  Object.fromEntries(Object.entries(part).filter(([, value]) => value !== undefined));
const inField = (over: Partial<FormFieldControlContext> = {}): FormFieldControlContext => ({
  ids: formFieldIds('f', { hints: [undefined], errors: [undefined] }),
  hasLabel: true,
  ...over,
});

describe('accept matching (criterion 1)', () => {
  const files = [file('a.PDF'), file('b.png', 'image/png'), file('c.txt', 'text/plain'), file('d')];
  const refused = (accept: string): string[] =>
    checkFiles(files, { accept, multiple: true }).rejections.map((r) => r.file.name);

  it.each([
    { accept: '.pdf', names: ['b.png', 'c.txt', 'd'] },
    { accept: '.PDF', names: ['b.png', 'c.txt', 'd'] },
    { accept: 'image/*', names: ['a.PDF', 'c.txt', 'd'] },
    { accept: 'image/png', names: ['a.PDF', 'c.txt', 'd'] },
    { accept: ' .png , image/*', names: ['a.PDF', 'c.txt', 'd'] },
    { accept: '', names: [] },
  ])('accept $accept refuses $names with the reason type', ({ accept, names }) => {
    expect(refused(accept)).toEqual(names);
    for (const rejection of checkFiles(files, { accept, multiple: true }).rejections) {
      expect(rejection.reasons).toEqual(['type']);
    }
  });

  it.each([
    { list: '*/*', incoming: [file('a.png', 'image/png')] },
    { list: '*/*', incoming: [file('untyped')] },
    { list: '.pdf, */*', incoming: [file('b.txt', 'text/plain'), file('untyped')] },
  ])('$list accepts every file, typed or not', ({ list, incoming }) => {
    expect(checkFiles(incoming, { accept: list, multiple: true })).toEqual({ value: incoming, rejections: [] });
  });

  it('matches a type without case', () => {
    expect(checkFiles([file('x', 'IMAGE/PNG')], { accept: 'image/png' }).rejections).toEqual([]);
  });
});

describe('the adding rule (criterion 3)', () => {
  const a = file('a');
  const b = file('b');
  const c = file('c');
  const d = file('d');

  it('single: the first passing file replaces the value, the others get count', () => {
    const result = checkFiles([a, b, c], { value: [d] });
    expect(result.value).toEqual([a]);
    expect(result.rejections.map((r) => [r.file.name, r.reasons])).toEqual([
      ['b', ['count']],
      ['c', ['count']],
    ]);
  });

  it('single: a refused first file lets the next passing one replace the value', () => {
    const result = checkFiles([file('big', '', 5), b], { maxSize: 3 });
    expect(result.value).toEqual([b]);
    expect(result.rejections.map((r) => [r.file.name, r.reasons])).toEqual([['big', ['size']]]);
  });

  it('single: the file the value already holds keeps the list itself', () => {
    const value = [a];
    expect(checkFiles([a], { value }).value).toBe(value);
    expect(checkFiles([a, b], { value }).value).toBe(value);
  });

  it('multiple adds after the current files, in order', () => {
    expect(checkFiles([c, d], { value: [a, b], multiple: true }).value).toEqual([a, b, c, d]);
  });

  it('multiple with maxFiles 3, two present, three incoming: one fits, two get count', () => {
    const result = checkFiles([a, b, c], { value: [d, file('e')], multiple: true, maxFiles: 3 });
    expect(result.value.map((f) => f.name)).toEqual(['d', 'e', 'a']);
    expect(result.rejections.map((r) => [r.file.name, r.reasons])).toEqual([
      ['b', ['count']],
      ['c', ['count']],
    ]);
  });

  it('a full list refuses everything and keeps the same value reference', () => {
    const value = [a, b];
    const result = checkFiles([c], { value, multiple: true, maxFiles: 2 });
    expect(result.value).toBe(value);
    expect(result.rejections).toEqual([{ file: c, reasons: ['count'] }]);
  });

  it('maxFiles is ignored without multiple', () => {
    expect(checkFiles([a], { value: [b, c], maxFiles: 5 }).value).toEqual([a]);
  });

  it('a file that breaks two rules gets type and size, never count', () => {
    const bad = file('x.txt', 'text/plain', 10);
    const result = checkFiles([bad], { accept: 'image/*', maxSize: 5, multiple: true, maxFiles: 0 });
    expect(result.rejections).toEqual([{ file: bad, reasons: ['type', 'size'] }]);
  });

  it('maxSize refuses only a larger file (the limit itself passes)', () => {
    const result = checkFiles([file('eq', '', 5), file('over', '', 6)], { maxSize: 5, multiple: true });
    expect(result.value.map((f) => f.name)).toEqual(['eq']);
    expect(result.rejections.map((r) => r.file.name)).toEqual(['over']);
  });

  it('an empty incoming list keeps the value and reports nothing', () => {
    const value = [a];
    const result = checkFiles([], { value });
    expect(result.value).toBe(value);
    expect(result.rejections).toEqual([]);
  });

  it('the same file twice is in the value twice', () => {
    expect(checkFiles([a], { value: [a], multiple: true }).value).toEqual([a, a]);
  });
});

describe('getFileUploadProps (criterion 2)', () => {
  it('empty: a group with the classes and the hidden input', () => {
    const parts = getFileUploadProps({});
    expect(defined(parts.root)).toEqual({ class: 'cck-file-upload', role: 'group' });
    expect(defined(parts.input)).toMatchObject({
      class: 'cck-file-upload__input',
      type: 'file',
      tabindex: -1,
      'aria-hidden': 'true',
    });
    expect(parts.input.style).toMatchObject({ position: 'absolute', width: '1px' });
    expect(defined(parts.trigger)).toEqual({ class: 'cck-file-upload__trigger', type: 'button' });
    expect(defined(parts.dropzone)).toEqual({ class: 'cck-file-upload__dropzone' });
    expect(parts.control.group).toBe(true);
    expect(parts.control.filled).toBe(false);
  });

  it('filled renders data-filled', () => {
    const { root, control } = getFileUploadProps({ value: [file('a')] });
    expect(root['data-filled']).toBe('');
    expect(control.filled).toBe(true);
  });

  it('disabled: native disabled on input and trigger, data-disabled on all four', () => {
    const { root, input, trigger, dropzone } = getFileUploadProps({ disabled: true });
    expect([root['data-disabled'], trigger['data-disabled'], dropzone['data-disabled']]).toEqual(['', '', '']);
    expect([input.disabled, trigger.disabled]).toEqual([true, true]);
    expect(trigger['aria-disabled']).toBeUndefined();
  });

  it('read-only: aria-disabled on the trigger, not native disabled, data-readonly', () => {
    const { root, input, trigger, dropzone } = getFileUploadProps({ readOnly: true });
    expect(trigger['aria-disabled']).toBe('true');
    expect(trigger.disabled).toBeUndefined();
    expect(input.disabled).toBeUndefined();
    expect([root['data-readonly'], trigger['data-readonly'], dropzone['data-readonly']]).toEqual(['', '', '']);
  });

  it('required with nothing is invalid and the input is required; a file clears it', () => {
    const empty = getFileUploadProps({ required: true });
    expect(empty.root['data-required']).toBe('');
    expect(empty.root['data-invalid']).toBe('');
    expect(empty.input.required).toBe(true);
    expect(empty.control.invalid).toBe(true);
    const filled = getFileUploadProps({ required: true, value: [file('a')] });
    expect(filled.root['data-invalid']).toBeUndefined();
    expect(filled.control.invalid).toBe(false);
  });

  it('invalid by the author shows data-invalid', () => {
    expect(getFileUploadProps({ invalid: true, value: [file('a')] }).root['data-invalid']).toBe('');
  });

  it('passes name, form, multiple and accept to the input only', () => {
    const { root, input } = getFileUploadProps({
      name: 'docs',
      form: 'f1',
      multiple: true,
      accept: 'image/*',
      id: 'up',
    });
    expect(defined(input)).toMatchObject({ name: 'docs', form: 'f1', multiple: true, accept: 'image/*' });
    expect(root.id).toBe('up');
    expect(root).not.toHaveProperty('name');
  });

  it('never renders "false" and drops empty strings', () => {
    const parts = getFileUploadProps({ name: '', form: '', accept: '', ariaLabel: '', multiple: false });
    expect(JSON.stringify(parts)).not.toContain('"false"');
    expect(defined(parts.input)).not.toHaveProperty('name');
    expect(defined(parts.input)).not.toHaveProperty('accept');
    expect(parts.root['aria-label']).toBeUndefined();
  });

  it('renders the drag state on the dropzone only', () => {
    const { root, dropzone } = getFileUploadProps({ dragging: true, dragReject: true });
    expect([dropzone['data-dragging'], dropzone['data-drag-reject']]).toEqual(['', '']);
    expect(root).not.toHaveProperty('data-dragging');
  });

  it('names the group by aria-label, aria-labelledby or the Label of its field', () => {
    expect(getFileUploadProps({}).named).toBe(false);
    expect(getFileUploadProps({ ariaLabel: 'Files' }).named).toBe(true);
    expect(getFileUploadProps({ ariaLabelledBy: 'x' }).root['aria-labelledby']).toBe('x');
    const labelled = getFileUploadProps({}, inField());
    expect(labelled.root['aria-labelledby']).toBe('f-label');
    expect(labelled.named).toBe(true);
    expect(getFileUploadProps({}, inField({ hasLabel: false })).named).toBe(false);
    expect(getFileUploadProps({ ariaLabel: 'Files' }, inField()).root['aria-labelledby']).toBeUndefined();
  });

  it('describes the group with the hints and the errors of its field, after the author ids', () => {
    const { root } = getFileUploadProps({ ariaDescribedBy: 'mine' }, inField());
    expect(root['aria-describedby']).toBe('mine f-hint-1 f-error-1');
  });

  it('writes no aria-invalid or aria-required', () => {
    const parts = getFileUploadProps({ required: true, invalid: true, touched: true });
    expect(JSON.stringify(parts)).not.toMatch(/aria-(invalid|required)/);
  });
});

describe('meta (criterion 2)', () => {
  const states = [
    {},
    { value: [file('a')] },
    { disabled: true },
    { readOnly: true },
    { required: true },
    { invalid: true },
    { pending: true, touched: true, dirty: true, submitted: true, focused: true, dragging: true, dragReject: true },
  ];
  it.each(['root', 'trigger', 'dropzone'] as const)('declares every data-* the %s emits', (part) => {
    const emitted = new Set<string>();
    for (const state of states) {
      for (const key of Object.keys(defined(getFileUploadProps(state)[part]))) {
        if (key.startsWith('data-')) emitted.add(key);
      }
    }
    expect([...emitted].sort()).toEqual([...fileUploadMeta.dataAttrs[part]].sort());
  });

  it.each([
    { fact: 'disabled', locked: { disabled: true } },
    { fact: 'read-only', locked: { readOnly: true } },
  ])('shows no drag attribute while the root is $fact, also when that starts during a drag', ({ locked }) => {
    const during = { dragging: true, dragReject: true };
    const before = getFileUploadProps(during).dropzone;
    const whileLocked = getFileUploadProps({ ...during, ...locked }).dropzone;
    const after = getFileUploadProps(during).dropzone;
    expect([before, whileLocked, after].map((zone) => [zone['data-dragging'], zone['data-drag-reject']])).toEqual([
      ['', ''],
      [undefined, undefined],
      ['', ''],
    ]);
  });

  it('shows no drag attribute while the FormField disables the root', () => {
    const zone = getFileUploadProps({ dragging: true }, inField({ state: { disabled: true } })).dropzone;
    expect(zone['data-dragging']).toBeUndefined();
  });

  it('declares the roles, the elements and one detail per attribute', () => {
    expect(fileUploadMeta.roles.root).toBe('group');
    expect(fileUploadMeta.defaultElements).toEqual({ root: 'div', input: 'input', trigger: 'button', dropzone: 'div' });
    const listed = new Set(Object.values(fileUploadMeta.dataAttrs).flat());
    expect(new Set(Object.keys(fileUploadMeta.dataAttrDetails ?? {}))).toEqual(listed);
  });

  it('names the classes of the Anatomy table', () => {
    expect(fileUploadAnatomy.classes).toEqual({
      root: 'cck-file-upload',
      input: 'cck-file-upload__input',
      trigger: 'cck-file-upload__trigger',
      dropzone: 'cck-file-upload__dropzone',
    });
  });
});

describe('config defaults (criterion 8)', () => {
  it('is one file at a time with no limit', () => {
    expect(FILE_UPLOAD_CONFIG_DEFAULTS).toEqual({ multiple: false });
  });
});

describe('writeInputFiles (criterion 7)', () => {
  let stub: ReturnType<typeof installFileInputStub>;
  beforeEach(() => {
    stub = installFileInputStub();
  });
  afterEach(() => {
    stub.restore();
  });

  it('writes the list and then an empty list into the input', () => {
    const input = stub.createInput();
    const a = file('a');
    const b = file('b');
    writeInputFiles(input, [a, b]);
    writeInputFiles(input, []);
    expect(input.writes).toEqual([[a, b], []]);
    expect(input.files).toHaveLength(0);
  });
});
