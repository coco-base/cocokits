// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView, pick } from '../../internal/tests/mount-helpers';
import { day, group, hiddenInputs, must, segment, shown } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/**
 * Presses the reset button and runs the task where the cdk reports a form reset, on a fake clock that starts only
 * here: the typing before it runs on the real one.
 */
const pressReset = async (): Promise<void> => {
  vi.useFakeTimers();
  await fireEvent.click(screen.getByText('Reset'));
  await vi.runOnlyPendingTimersAsync();
  await nextTick();
};

const submitHandler = (): ReturnType<typeof vi.fn<(event: SubmitEvent) => void>> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const form = (): HTMLFormElement => pick(document.body, 'form') as HTMLFormElement;

describe('DateField hidden input', () => {
  it('is the last element child of the root, after the last segment, with the date as text', () => {
    mountView(() => day({ name: 'day', defaultValue: new Date(2026, 11, 5, 14, 35) }));
    const input = must(hiddenInputs()[0]);
    expect(group().lastElementChild).toBe(input);
    expect(input.previousElementSibling?.getAttribute('data-type')).toBe('year');
    expect(input.value).toBe('2026-12-05');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('tabindex')).toBe('-1');
    expect(input.hasAttribute('class')).toBe(false);
  });

  it('holds an empty text for an empty field', () => {
    mountView(() => day({ name: 'day' }));
    expect(hiddenInputs()[0]?.value).toBe('');
  });

  it('renders also without a name, with no name attribute', () => {
    mountView(() => day());
    expect(hiddenInputs()).toHaveLength(1);
    expect(hiddenInputs()[0]?.hasAttribute('name')).toBe(false);
  });

  it('sends the date under the name, also to the form named by the form prop', () => {
    const handler = submitHandler();
    mountView(() => [
      h('form', { id: 'other', onSubmit: handler }),
      day({ name: 'day', form: 'other', defaultValue: '2026-12-05' }),
    ]);
    form().requestSubmit();
    expect(new FormData(form()).get('day')).toBe('2026-12-05');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('follows the typed value', async () => {
    const user = userEvent.setup();
    mountView(() => day({ name: 'day' }));
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('follows a value written from outside', async () => {
    const value = ref<Date | null>(null);
    mountView(() => day({ name: 'day', modelValue: value.value }));
    value.value = new Date(2024, 1, 29);
    await nextTick();
    expect(hiddenInputs()[0]?.value).toBe('2024-02-29');
  });
});

describe('DateField required', () => {
  it('blocks a native submit while empty and focuses the first editable segment', async () => {
    const user = userEvent.setup();
    const handler = submitHandler();
    mountView(() =>
      h('form', { onSubmit: handler }, [day({ name: 'day', required: true }), h('button', { type: 'submit' }, 'Send')]),
    );
    expect(hiddenInputs()[0]?.required).toBe(true);
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
    expect(group().hasAttribute('data-submitted')).toBe(true);
    await user.keyboard('12052026');
    await user.click(screen.getByText('Send'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(new FormData(form()).get('day')).toBe('2026-12-05');
  });

  it('requires with no name too', () => {
    mountView(() => h('form', null, [day({ required: true })]));
    expect(form().checkValidity()).toBe(false);
  });
});

describe('DateField reset and fieldset', () => {
  it('restores the value at mount and emits the model', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      h('form', null, [
        day({ name: 'day', defaultValue: '2026-12-05', 'onUpdate:modelValue': onUpdate }),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('6');
    onUpdate.mockClear();
    await pressReset();
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect((onUpdate.mock.calls[0]?.[0] as Date).getDate()).toBe(5);
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
    expect(group().hasAttribute('data-dirty')).toBe(false);
  });

  it('restores an empty field without a name', async () => {
    const user = userEvent.setup();
    mountView(() => h('form', null, [day(), h('button', { type: 'reset' }, 'Reset')]));
    await user.click(segment('month'));
    await user.keyboard('12052026');
    await pressReset();
    expect(shown()).toEqual(['mm', 'dd', 'yyyy']);
  });

  it('keeps the value when the reset is canceled', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      h(
        'form',
        {
          onReset: (event: Event) => {
            event.preventDefault();
          },
        },
        [day({ defaultValue: '2026-12-05', 'onUpdate:modelValue': onUpdate }), h('button', { type: 'reset' }, 'Reset')],
      ),
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    onUpdate.mockClear();
    await pressReset();
    expect(shown()[1]).toBe('6');
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('is disabled by a disabled fieldset', async () => {
    mountView(() => h('fieldset', { disabled: true }, [day({ name: 'day', defaultValue: '2026-12-05' })]));
    await nextTick();
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
  });
});
