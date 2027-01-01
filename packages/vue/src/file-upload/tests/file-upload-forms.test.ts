// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef, type VNodeRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { FileUploadTrigger } from '../index';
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
  it('keeps a pick over a list the parent keeps, and writes the next list of the parent into the input', async () => {
    const value = shallowRef([makeFile('a.txt')]);
    const changes: string[][] = [];
    mountView(() =>
      upload({ modelValue: value.value, 'onUpdate:modelValue': (next: File[]) => changes.push(namesOf(next)) }),
    );
    await user.upload(inputOf(), makeFile('b.txt'));
    await nextTask();
    expect(changes).toEqual([['b.txt']]);
    expect(namesOf(inputOf().files)).toEqual(['b.txt']);
    value.value = [makeFile('c.txt')];
    await nextTask();
    expect(namesOf(inputOf().files)).toEqual(['c.txt']);
    expect(changes).toHaveLength(1);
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

interface Handle {
  readonly focus: (options?: FocusOptions) => void;
  readonly reset: () => void;
}

const preventDefault = (event: Event): void => {
  event.preventDefault();
};

describe('File upload methods', () => {
  /** An upload whose component ref the returned function reads. */
  function withRef(): { ref: VNodeRef; handle: () => Handle } {
    let current: unknown = null;
    return {
      ref: (instance) => {
        current = instance;
      },
      handle: () => current as Handle,
    };
  }

  it('focuses the first enabled trigger with focus() and its options', () => {
    const { ref: rootRef, handle } = withRef();
    mountView(() =>
      upload({ ref: rootRef }, () => [
        h('fieldset', { disabled: true }, [h(FileUploadTrigger, null, () => 'Off')]),
        h(FileUploadTrigger, null, () => 'First'),
        h(FileUploadTrigger, null, () => 'Second'),
      ]),
    );
    const first = screen.getByRole('button', { name: 'First' });
    const focus = vi.spyOn(first, 'focus');
    handle().focus({ preventScroll: true });
    expect(document.activeElement).toBe(first);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('focuses nothing while the root is disabled, also with a trigger that is no native button', () => {
    const { ref: rootRef, handle } = withRef();
    mountView(() =>
      upload({ ref: rootRef, disabled: true }, () => [
        h(FileUploadTrigger, null, () => 'Native'),
        h(FileUploadTrigger, { as: 'div' }, () => 'Other'),
      ]),
    );
    handle().focus();
    expect(document.activeElement).toBe(document.body);
  });

  it('clears touched, dirty, submitted and a blocked submit with reset(), and keeps the files', async () => {
    const { ref: rootRef, handle } = withRef();
    const { emitted, listeners } = recorder();
    const { container } = mountView(() =>
      h('form', { onSubmit: preventDefault }, [
        upload({ ref: rootRef, ...listeners }),
        h('button', { type: 'button' }, 'Outside'),
      ]),
    );
    const facts = (): string[] =>
      ['data-touched', 'data-dirty', 'data-submitted'].filter((name) => rootOf().hasAttribute(name));
    await user.upload(inputOf(), makeFile('a.txt'));
    handle().focus();
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    container.querySelector('form')?.requestSubmit();
    await nextTick();
    expect(facts()).toEqual(['data-touched', 'data-dirty', 'data-submitted']);
    emitted.length = 0;
    handle().reset();
    await nextTick();
    expect(facts()).toEqual([]);
    expect(namesOf(inputOf().files)).toEqual(['a.txt']);
    expect(emitted).toEqual([]);
    failValidation();
    await nextTick();
    expect(facts()).toEqual(['data-submitted']);
    handle().reset();
    await nextTick();
    expect(facts()).toEqual([]);
  });
});
