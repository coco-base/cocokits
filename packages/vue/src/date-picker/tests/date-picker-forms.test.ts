// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  hiddenInputs,
  must,
  mountView,
  nextTask,
  picker,
  rangePicker,
  root,
  segment,
  shown,
  stubTopLayer,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const submitHandler = (): ReturnType<typeof vi.fn<(event: SubmitEvent) => void>> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const form = (): HTMLFormElement => must(document.querySelector('form'));

describe('DatePicker hidden inputs', () => {
  it('are the last element children of the root, as text, and render also without a name', () => {
    mountView(() => picker({ defaultValue: new Date(2026, 11, 5, 14, 35), name: 'visit' }));
    const input = must(hiddenInputs()[0]);
    expect(root().lastElementChild).toBe(input);
    expect(input.value).toBe('2026-12-05');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.name).toBe('visit');
    cleanup();
    mountView(() => picker());
    expect(hiddenInputs()).toHaveLength(1);
    expect(hiddenInputs()[0]?.hasAttribute('name')).toBe(false);
    expect(hiddenInputs()[0]?.value).toBe('');
  });

  it('send the date under the name, also to the form named by the form prop', () => {
    const handler = submitHandler();
    mountView(() => [
      h('form', { id: 'other', onSubmit: handler }),
      picker({ name: 'visit', form: 'other', defaultValue: '2026-12-05' }),
    ]);
    form().requestSubmit();
    expect(new FormData(form()).get('visit')).toBe('2026-12-05');
  });

  it('send the start and the end of a range picker under their own names', () => {
    const handler = submitHandler();
    mountView(() =>
      h('form', { onSubmit: handler }, [
        rangePicker({ startName: 'from', endName: 'to', defaultValue: { start: '2026-12-05', end: '2026-12-12' } }),
      ]),
    );
    form().requestSubmit();
    const data = new FormData(form());
    expect([data.get('from'), data.get('to')]).toEqual(['2026-12-05', '2026-12-12']);
    expect(root().lastElementChild).toBe(hiddenInputs()[1]);
  });

  it('follow the typed value and carry required and disabled', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ name: 'visit', required: true, disabled: true }));
    expect(hiddenInputs()[0]?.required).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    cleanup();
    mountView(() => picker({ name: 'visit' }));
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });
});

describe('DatePicker required', () => {
  it('blocks a native submit while empty and focuses the first editable segment', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    mountView(() =>
      h('form', { onSubmit: handler }, [
        picker({ name: 'visit', required: true }),
        h('button', { type: 'submit' }, 'Send'),
      ]),
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
    expect(root().hasAttribute('data-submitted')).toBe(true);
    await user.keyboard('12052026');
    await user.click(screen.getByText('Send'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(new FormData(form()).get('visit')).toBe('2026-12-05');
  });

  it('blocks a range picker with both sides empty', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    mountView(() =>
      h('form', { onSubmit: handler }, [
        rangePicker({ startName: 'from', endName: 'to', required: true }),
        h('button', { type: 'submit' }, 'Send'),
      ]),
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('DatePicker reset', () => {
  it('restores the value at mount and reports one change', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      h('form', null, [
        picker({ name: 'visit', defaultValue: '2026-12-05', 'onUpdate:modelValue': onUpdate }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('6');
    expect(root().hasAttribute('data-dirty')).toBe(true);
    onUpdate.mockClear();
    await user.click(screen.getByText('Reset'));
    await nextTask();
    await nextTask();
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
    expect(root().hasAttribute('data-dirty')).toBe(false);
  });

  it('restores a range picker', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h('form', null, [
        rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' } }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.click(segment('day', 'End date'));
    await user.keyboard('{ArrowUp}');
    await user.click(screen.getByText('Reset'));
    await nextTask();
    await nextTask();
    expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
  });
});
