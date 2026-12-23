// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { fileList, installFileInputStub, makeFile } from './file-input-stub';
import { bound, inputOf, namesOf, nextFrame, nextTask, rootOf, upload } from './fixtures';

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

/** Records what the root emits. */
function recorder(): { emitted: unknown[]; listeners: Record<string, unknown> } {
  const emitted: unknown[] = [];
  return {
    emitted,
    listeners: {
      'onUpdate:modelValue': (value: unknown) => emitted.push(value),
      onReject: (list: unknown) => emitted.push(list),
    },
  };
}

const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Choose' });

const failValidation = (): void => {
  inputOf().dispatchEvent(new Event('invalid', { cancelable: true }));
};

describe('File upload cancel', () => {
  const held = [makeFile('a.txt')];

  it.each([
    { name: 'kept files, single', multiple: false, native: ['other.txt'] },
    { name: 'emptied input, single', multiple: false, native: [] },
    { name: 'kept files, multiple', multiple: true, native: ['other.txt'] },
    { name: 'emptied input, multiple', multiple: true, native: [] },
  ])('writes the value back and emits nothing: $name', async ({ multiple, native }) => {
    const { emitted, listeners } = recorder();
    mountView(() => upload({ modelValue: held, multiple, ...listeners }));
    await nextTask();
    inputOf().files = fileList(native.map((name) => makeFile(name)));
    await fireEvent(inputOf(), new Event('cancel'));
    await nextTask();
    expect(emitted).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
  });
});

describe('File upload pick after a lock', () => {
  it.each([
    { name: 'disabled', lock: 'disabled' },
    { name: 'read-only', lock: 'readonly' },
  ])('adds nothing, emits nothing and writes the value back: $name', async ({ lock }) => {
    const locked = ref(false);
    const value = [makeFile('a.txt')];
    const { emitted, listeners } = recorder();
    mountView(() => upload({ modelValue: value, [lock]: locked.value, maxSize: 10, ...listeners }));
    await nextTask();
    locked.value = true;
    await nextTask();
    inputOf().files = fileList([makeFile('b.txt'), makeFile('large.txt', 'text/plain', 100)]);
    await fireEvent(inputOf(), new Event('change'));
    await nextTask();
    expect(emitted).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
  });
});

describe('File upload controlled by a parent', () => {
  it('keeps the list of a parent that ignores update:modelValue, and the refused pick leaves the input', async () => {
    const value = [makeFile('a.txt')];
    const changes: string[][] = [];
    mountView(() =>
      upload({ modelValue: value, 'onUpdate:modelValue': (next: File[]) => changes.push(namesOf(next)) }),
    );
    await user.upload(inputOf(), makeFile('b.txt'));
    await nextTask();
    expect(changes).toEqual([['b.txt']]);
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
  });
});

describe('File upload failed validation', () => {
  it('sets only the submitted fact, so turning required off while empty removes data-invalid', async () => {
    const required = ref(true);
    mountView(() => upload({ required: required.value }));
    failValidation();
    await nextFrame();
    expect(rootOf().hasAttribute('data-invalid')).toBe(true);
    required.value = false;
    await nextTask();
    expect(rootOf().hasAttribute('data-invalid')).toBe(false);
    expect(rootOf().hasAttribute('data-submitted')).toBe(true);
  });

  it('focuses the trigger at the invalid event and again after a frame', async () => {
    mountView(() => upload({ required: true }));
    failValidation();
    expect(document.activeElement).toBe(trigger());
    // The browser focuses the invalid input right after the event.
    inputOf().focus();
    await nextFrame();
    expect(document.activeElement).toBe(trigger());
  });

  it('replaces a pending focus with a newer one', async () => {
    mountView(() => upload({ required: true }));
    const focus = vi.spyOn(trigger(), 'focus');
    failValidation();
    failValidation();
    await nextFrame();
    expect(focus).toHaveBeenCalledTimes(3);
  });

  it('runs no focus call after an unmount before the frame', async () => {
    const view = mountView(() => upload({ required: true }));
    const focus = vi.spyOn(trigger(), 'focus');
    failValidation();
    focus.mockClear();
    view.unmount();
    await nextFrame();
    expect(focus).not.toHaveBeenCalled();
  });
});

describe('File upload native form', () => {
  it('has no FormData entry while the root is disabled', () => {
    mountView(() =>
      h('form', { 'data-testid': 'form' }, [
        upload({ name: 'on' }),
        upload({ name: 'off', disabled: true, 'aria-label': 'Off' }),
      ]),
    );
    const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
    expect(data.has('on')).toBe(true);
    expect(data.has('off')).toBe(false);
  });

  it('is emptied by the reset of the form it names with form, from outside that form', async () => {
    const { files, props } = bound();
    mountView(() => [h('form', { id: 'owner', 'data-testid': 'form' }), upload({ ...props(), form: 'owner' })]);
    await user.upload(inputOf(), makeFile('a.txt'));
    expect(inputOf().form).toBe(screen.getByTestId('form'));
    expect(namesOf(files.value)).toEqual(['a.txt']);
    screen.getByTestId<HTMLFormElement>('form').reset();
    await nextTask();
    expect(namesOf(files.value)).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual([]);
  });
});
