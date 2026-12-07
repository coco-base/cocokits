// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { mountView } from '../../internal/tests/mount-helpers';
import { TimePickerRoot } from '../index';
import { hiddenInput, must, optionTexts, picker, root, segment, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const open = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(trigger());
  await screen.findByRole('listbox');
};

describe('TimePicker names', () => {
  it('names the trigger and the list by the label ids of the root', async () => {
    const user = userEvent.setup();
    mountView(() => [
      h('span', { id: 'cap' }, 'Meeting'),
      picker({ 'aria-label': undefined, 'aria-labelledby': 'cap' }),
    ]);
    expect(trigger().getAttribute('aria-labelledby')).toBe(`${trigger().id} cap`);
    expect(trigger().getAttribute('aria-label')).toBe('Choose time');
    await open(user);
    expect(screen.getByRole('listbox', { name: 'Meeting' })).toBeTruthy();
    expect(trigger().getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0]?.id);
    expect(optionTexts().length).toBe(48);
  });

  it('is a group control of its form field and the list lines up with its box', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(FormField, null, {
        label: () => h(Label, null, () => 'Start'),
        default: () => h(TimePickerRoot, { locale: 'en-US' }),
      }),
    );
    expect(await screen.findByRole('group', { name: 'Start' })).toBe(root());
    expect(root().getAttribute('aria-labelledby')).toBeTruthy();
    await open(user);
    expect(screen.getByRole('listbox', { name: 'Start' })).toBeTruthy();
  });
});

describe('TimePicker forms', () => {
  it('writes the time as text in the hidden input after a choice and after typing', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ name: 'start', min: '09:00', max: '10:00' }));
    expect(hiddenInput()?.name).toBe('start');
    expect(hiddenInput()?.value).toBe('');
    await open(user);
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(hiddenInput()?.value).toBe('09:30');
    await user.click(segment('hour'));
    await user.keyboard('11');
    expect(hiddenInput()?.value).toBe('11:30');
  });

  it('renders the hidden input without a name when none is given, and a seconds text at second granularity', () => {
    mountView(() => picker({ granularity: 'second', defaultValue: new Date(2026, 0, 1, 9, 5, 7) }));
    expect(hiddenInput()?.hasAttribute('name')).toBe(false);
    expect(hiddenInput()?.value).toBe('09:05:07');
  });

  it('submits through a form, blocks a required empty picker and resets to the mount value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountView(() =>
      h('form', { onSubmit }, [
        picker({ name: 'start', required: true, min: '09:00', max: '10:00', 'onUpdate:modelValue': onChange }),
        h('button', { type: 'submit' }, 'Send'),
        h('button', { type: 'reset' }, 'Reset'),
      ]),
    );
    await user.click(screen.getByText('Send'));
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('hour'));
    });
    await open(user);
    await user.click(screen.getByRole('option', { name: '10:00 AM' }));
    await user.click(screen.getByText('Send'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const form = must(document.querySelector('form'));
    expect(new FormData(form).get('start')).toBe('10:00');
    await fireEvent.reset(form);
    await waitFor(() => {
      expect(onChange.mock.calls.at(-1)?.[0]).toBeNull();
    });
    expect(hiddenInput()?.value).toBe('');
  });

  it('is touched when focus leaves the picker, not when the list closes or focus moves to the trigger', async () => {
    const user = userEvent.setup();
    mountView(() => [
      picker({ min: '09:00', max: '10:00' }),
      h('button', { id: 'outside', type: 'button' }, 'Outside'),
    ]);
    await user.click(segment('hour'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-focused')).toBe(false);
  });

  it('disables the trigger and the hidden input inside a disabled fieldset', async () => {
    mountView(() => h('fieldset', { disabled: true }, [picker({ name: 'start' })]));
    await waitFor(() => {
      expect(root().hasAttribute('data-disabled')).toBe(true);
    });
    expect(trigger().disabled).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInput()?.disabled).toBe(true);
  });
});
