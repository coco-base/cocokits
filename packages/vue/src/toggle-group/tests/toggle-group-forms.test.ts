// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { must, nextTask } from '../../internal/tests/choice-helpers';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../index';
import { mountView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const toggles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toggle')];
const pressed = (): string[] =>
  toggles().flatMap((item) => (item.getAttribute('data-pressed') === null ? [] : [item.textContent]));
const form = (): HTMLFormElement => must(document.querySelector('form'));
const hidden = (): HTMLInputElement[] => [...document.querySelectorAll<HTMLInputElement>('input[type="text"]')];

/** A real form with a group and the buttons around it. */
function formView(group: Record<string, unknown> = {}, formProps: Record<string, unknown> = {}) {
  return () =>
    h('form', { id: 'f', ...formProps }, [
      h(ToggleGroup, { 'aria-label': 'Days', name: 'days', ...group }, () =>
        ['mon', 'tue', 'wed'].map((value) => h(Toggle, { key: value, value }, () => value)),
      ),
      h('button', { type: 'submit' }, 'Save'),
      h('button', { type: 'reset' }, 'Reset'),
    ]);
}
const formData = (): FormData => new FormData(form());

describe('ToggleGroup hidden inputs', () => {
  it('renders one input per pressed value, in the press order, and none when empty', async () => {
    mountView(formView({ multiple: true }));
    expect(hidden()).toHaveLength(0);
    await userEvent.click(screen.getByText('wed'));
    await userEvent.click(screen.getByText('mon'));
    expect(formData().getAll('days')).toEqual(['wed', 'mon']);
    await userEvent.click(screen.getByText('wed'));
    expect(formData().getAll('days')).toEqual(['mon']);
  });

  it('submits the single value as one entry', async () => {
    mountView(formView({ defaultValue: 'tue' }));
    expect(formData().getAll('days')).toEqual(['tue']);
    await userEvent.click(screen.getByText('wed'));
    expect(formData().getAll('days')).toEqual(['wed']);
  });

  it('renders no input without a name and without required, and none on the root', () => {
    mountView(formView({ name: undefined, defaultValue: 'tue' }));
    expect(hidden()).toHaveLength(0);
    expect(screen.getByRole('radiogroup').hasAttribute('name')).toBe(false);
  });

  it('blocks the submit while required and empty, and moves focus to the tab stop', async () => {
    mountView(formView({ required: true }));
    await nextTick();
    const owner = form();
    expect(owner.checkValidity()).toBe(false);
    owner.requestSubmit();
    await nextTask();
    expect(document.activeElement).toBe(toggles()[0]);
    expect(screen.getByRole('radiogroup').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('radiogroup').hasAttribute('data-invalid')).toBe(true);
    await userEvent.click(screen.getByText('tue'));
    expect(owner.checkValidity()).toBe(true);
    expect(screen.getByRole('radiogroup').hasAttribute('aria-invalid')).toBe(false);
  });

  it('shows the invalid state only after the user left the group', async () => {
    mountView(() => [h('button', 'before'), formView({ required: true })(), h('button', 'after')]);
    await nextTick();
    expect(screen.getByRole('radiogroup').hasAttribute('data-invalid')).toBe(false);
    toggles()[0]?.focus();
    expect(screen.getByRole('radiogroup').hasAttribute('data-invalid')).toBe(false);
    await userEvent.tab();
    expect(screen.getByRole('radiogroup').hasAttribute('data-invalid')).toBe(true);
  });

  it('ties the inputs to another form with form', () => {
    mountView(() => [
      h('form', { id: 'other' }),
      h(ToggleGroup, { 'aria-label': 'Days', name: 'days', form: 'other', defaultValue: 'mon' }, () =>
        h(Toggle, { value: 'mon' }, () => 'mon'),
      ),
    ]);
    const other = document.getElementById('other') as HTMLFormElement;
    expect(new FormData(other).getAll('days')).toEqual(['mon']);
    expect(hidden()[0]?.getAttribute('form')).toBe('other');
  });
});

describe('ToggleGroup form reset and fieldset', () => {
  it('restores the mount value on reset and reports once when the value changes', async () => {
    const updates: unknown[] = [];
    mountView(formView({ defaultValue: 'mon', 'onUpdate:modelValue': (v: unknown) => updates.push(v) }));
    await userEvent.click(screen.getByText('tue'));
    expect(pressed()).toEqual(['tue']);
    form().reset();
    await nextTask();
    await nextTick();
    expect(pressed()).toEqual(['mon']);
    expect(updates).toEqual(['tue', 'mon']);
    expect(formData().getAll('days')).toEqual(['mon']);
    form().reset();
    await nextTask();
    expect(updates).toEqual(['tue', 'mon']);
  });

  it.each([
    ['single', false],
    ['multiple', true],
  ])('reports nothing on reset while a %s group still has no value', async (_mode, multiple) => {
    const updates: unknown[] = [];
    mountView(formView({ multiple, 'onUpdate:modelValue': (v: unknown) => updates.push(v) }));
    form().reset();
    await nextTask();
    expect(updates).toEqual([]);
  });

  it.each([
    { turned: 'on', from: false, empty: [], change: ['tue'] },
    { turned: 'off', from: true, empty: null, change: 'tue' },
  ])(
    'after multiple turned $turned, reports nothing on reset while untouched and still resets a real change',
    async ({ from, empty, change }) => {
      const multiple = ref(from);
      const updates: unknown[] = [];
      mountView(() => formView({ multiple: multiple.value, 'onUpdate:modelValue': (v: unknown) => updates.push(v) })());
      multiple.value = !from;
      await nextTick();
      form().reset();
      await nextTask();
      expect(updates).toEqual([]);
      await userEvent.click(screen.getByText('tue'));
      expect(pressed()).toEqual(['tue']);
      form().reset();
      await nextTask();
      await nextTick();
      expect(pressed()).toEqual([]);
      expect(updates).toEqual([change, empty]);
    },
  );

  it('restores a list and clears the touched state on reset', async () => {
    const updates: unknown[] = [];
    mountView(
      formView({
        multiple: true,
        required: true,
        defaultValue: ['mon'],
        'onUpdate:modelValue': (v: unknown) => updates.push(v),
      }),
    );
    await userEvent.click(screen.getByText('mon'));
    form().reset();
    await nextTask();
    await nextTick();
    expect(pressed()).toEqual(['mon']);
    expect(updates).toEqual([[], ['mon']]);
  });

  it('is disabled by a disabling fieldset', async () => {
    mountView(() =>
      h('form', [
        h('fieldset', { disabled: true }, [
          h(ToggleGroup, { 'aria-label': 'Days' }, () => h(Toggle, { value: 'mon' }, () => 'mon')),
        ]),
      ]),
    );
    await nextTick();
    await nextTick();
    expect(toggles()[0]?.hasAttribute('data-disabled')).toBe(true);
    expect((toggles()[0] as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('radiogroup').hasAttribute('data-disabled')).toBe(true);
    expect(screen.getByRole('radiogroup').getAttribute('aria-disabled')).toBe('true');
  });

  it.each([
    ['no Toggle is disabled by its own prop', []],
    ['the first Toggle is disabled by its own prop', ['mon']],
    ['every Toggle is disabled by its own prop', ['mon', 'tue']],
  ])('follows the disabled state of the fieldset while %s', async (_case, own) => {
    const fieldsetDisabled = ref(false);
    mountView(() =>
      h('fieldset', { disabled: fieldsetDisabled.value }, [
        h(ToggleGroup, { 'aria-label': 'Days' }, () =>
          ['mon', 'tue'].map((value) => h(Toggle, { key: value, value, disabled: own.includes(value) }, () => value)),
        ),
      ]),
    );
    const group = screen.getByRole('radiogroup');
    await nextTick();
    expect(group.hasAttribute('data-disabled')).toBe(false);
    expect(group.hasAttribute('aria-disabled')).toBe(false);
    fieldsetDisabled.value = true;
    await waitFor(() => {
      expect(group.getAttribute('aria-disabled')).toBe('true');
    });
    expect(group.hasAttribute('data-disabled')).toBe(true);
    fieldsetDisabled.value = false;
    await waitFor(() => {
      expect(group.hasAttribute('data-disabled')).toBe(false);
    });
    expect(group.hasAttribute('aria-disabled')).toBe(false);
  });

  it('is not disabled while a fieldset disables only its first Toggle', async () => {
    mountView(() =>
      h(ToggleGroup, { 'aria-label': 'Days' }, () => [
        h('fieldset', { disabled: true }, [h(Toggle, { value: 'mon' }, () => 'mon')]),
        h(Toggle, { value: 'tue' }, () => 'tue'),
      ]),
    );
    await nextTick();
    await nextTick();
    const group = screen.getByRole('radiogroup');
    expect((toggles()[0] as HTMLButtonElement).matches(':disabled')).toBe(true);
    expect((toggles()[1] as HTMLButtonElement).disabled).toBe(false);
    expect(group.hasAttribute('data-disabled')).toBe(false);
    expect(group.hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('ToggleGroup blur', () => {
  it('emits blur once when the focus leaves the group, not while it moves inside', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountView(formView({ onBlur }));
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByText('tue'));
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
