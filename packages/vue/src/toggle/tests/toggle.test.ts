// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, type VNode } from 'vue';
import { toggleMeta } from '@cocokits/machines/toggle';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { nextFrame, nextTask } from '../../internal/tests/choice-helpers';
import { ToggleGroup } from '../../toggle-group';
import { Toggle } from '../index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const toggle = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Bold' });

describe('Toggle', () => {
  it('renders a native button with aria-pressed and the declared data attributes', () => {
    mountView(() => h(Toggle, null, () => 'Bold'));
    expect(toggle().tagName).toBe('BUTTON');
    expect(toggle().getAttribute('type')).toBe('button');
    expect(toggle().className).toBe('cck-toggle');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().hasAttribute('data-pressed')).toBe(false);
    expect(toggle().hasAttribute('role')).toBe(false);
    expect(toggleMeta.defaultElements?.root).toBe('button');
  });

  it('flips on click, Enter and Space and reports each press once', async () => {
    const updates: boolean[] = [];
    mountView(() => h(Toggle, { 'onUpdate:modelValue': (v: boolean) => updates.push(v) }, () => 'Bold'));
    await userEvent.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().hasAttribute('data-pressed')).toBe(true);
    toggle().focus();
    await userEvent.keyboard('{Enter}');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    await userEvent.keyboard(' ');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(updates).toEqual([true, false, true]);
  });

  it('starts from defaultPressed', () => {
    mountView(() => h(Toggle, { defaultPressed: true }, () => 'Bold'));
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the state when a click handler calls preventDefault', async () => {
    const updates: boolean[] = [];
    mountView(() =>
      h(
        Toggle,
        {
          onClick: (event: Event) => {
            event.preventDefault();
          },
          'onUpdate:modelValue': (v: boolean) => updates.push(v),
        },
        () => 'Bold',
      ),
    );
    await userEvent.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(updates).toEqual([]);
  });

  it('changes nothing when disabled and marks it', async () => {
    const updates: boolean[] = [];
    mountView(() =>
      h(Toggle, { disabled: true, 'onUpdate:modelValue': (v: boolean) => updates.push(v) }, () => 'Bold'),
    );
    await userEvent.click(toggle());
    expect(toggle().disabled).toBe(true);
    expect(toggle().hasAttribute('data-disabled')).toBe(true);
    expect(updates).toEqual([]);
  });

  it('follows a parent write without reporting it, and shows a press at once over a value the parent keeps', async () => {
    const pressed = ref(false);
    const updates: boolean[] = [];
    mountView(() =>
      h(Toggle, { modelValue: pressed.value, 'onUpdate:modelValue': (v: boolean) => updates.push(v) }, () => 'Bold'),
    );
    pressed.value = true;
    await nextTick();
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(updates).toEqual([]);
    await userEvent.click(toggle());
    expect(updates).toEqual([false]);
    await nextTick();
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });

  it('takes the machine markers over the attrs of the consumer', () => {
    mountView(() =>
      h(Toggle, { 'aria-pressed': 'false', 'data-pressed': '', defaultPressed: false, id: 'mine' }, () => 'Bold'),
    );
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().hasAttribute('data-pressed')).toBe(false);
    expect(toggle().id).toBe('mine');
  });

  it('renders the element of as without a native button: aria-disabled, no type, no press when disabled', async () => {
    const updates: boolean[] = [];
    mountView(() =>
      h(Toggle, { as: 'span', disabled: true, 'onUpdate:modelValue': (v: boolean) => updates.push(v) }, () => 'Bold'),
    );
    const span = screen.getByText('Bold');
    expect(span.tagName).toBe('SPAN');
    expect(span.hasAttribute('type')).toBe(false);
    expect(span.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(span);
    expect(updates).toEqual([]);
  });

  it('merges onto its child with asChild', () => {
    mountView(() =>
      h(Toggle, { asChild: true, defaultPressed: true }, () => h('a', { href: '#', class: 'mine' }, 'Bold')),
    );
    const link = screen.getByText('Bold');
    expect(link.tagName).toBe('A');
    expect(link.classList.contains('cck-toggle')).toBe(true);
    expect(link.classList.contains('mine')).toBe(true);
    expect(link.getAttribute('aria-pressed')).toBe('true');
  });

  it('gives an element that is not a native button the button role, a tab stop and the keys', async () => {
    const updates: boolean[] = [];
    mountView(() => h(Toggle, { as: 'span', 'onUpdate:modelValue': (v: boolean) => updates.push(v) }, () => 'Bold'));
    const span = toggle();
    expect(span.tagName).toBe('SPAN');
    expect(span.getAttribute('tabindex')).toBe('0');
    span.focus();
    await userEvent.keyboard('{Enter}');
    expect(span.getAttribute('aria-pressed')).toBe('true');
    await userEvent.keyboard(' ');
    expect(span.getAttribute('aria-pressed')).toBe('false');
    expect(updates).toEqual([true, false]);
  });

  it.each([
    { name: 'as', props: { as: 'span' }, content: (): string => 'Bold' },
    { name: 'asChild', props: { asChild: true }, content: (): VNode => h('span', 'Bold') },
  ])('runs no click listener of the consumer on a disabled element of $name', async ({ props, content }) => {
    const onClick = vi.fn();
    mountView(() => h(Toggle, { ...props, disabled: true, onClick }, content));
    const span = screen.getByText('Bold');
    expect(span.getAttribute('tabindex')).toBe('-1');
    await userEvent.click(span);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps the radio role and the tab stop of a single group on another element, and presses with the keys', async () => {
    mountView(() =>
      h(ToggleGroup, { 'aria-label': 'Style' }, () => [
        h(Toggle, { as: 'span', value: 'bold' }, () => 'Bold'),
        h(Toggle, { as: 'span', value: 'italic' }, () => 'Italic'),
      ]),
    );
    await nextTick();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('tabindex'))).toEqual(['0', '-1']);
    radios[0]?.focus();
    await userEvent.keyboard(' ');
    expect(radios[0]?.getAttribute('aria-checked')).toBe('true');
  });

  it.each([
    { name: 'as', props: { as: 'span' }, content: (): string => 'Bold' },
    {
      name: 'an asChild button',
      props: { asChild: true },
      content: (): VNode => h('button', { type: 'button' }, 'Bold'),
    },
  ])('is disabled by a disabling fieldset with $name', async ({ props, content }) => {
    const disabled = ref(true);
    mountView(() => h('fieldset', { disabled: disabled.value }, [h(Toggle, props, content)]));
    await nextTick();
    expect(screen.getByText('Bold').hasAttribute('data-disabled')).toBe(true);
    disabled.value = false;
    await vi.waitFor(() => {
      expect(screen.getByText('Bold').hasAttribute('data-disabled')).toBe(false);
    });
  });

  it('follows the button of asChild when the child swaps it', async () => {
    const first = ref(true);
    const Child = defineComponent({
      setup: () => () => h('button', { key: String(first.value), type: 'button' }, 'Bold'),
    });
    mountView(() => h('fieldset', [h(Toggle, { asChild: true }, () => h(Child))]));
    first.value = false;
    await nextTick();
    screen.getByRole<HTMLFieldSetElement>('group').disabled = true;
    await vi.waitFor(() => {
      expect(toggle().hasAttribute('data-disabled')).toBe(true);
    });
  });

  it('resets its group with the form when it is an asChild button', async () => {
    mountView(() =>
      h('form', { 'aria-label': 'Form' }, [
        h(ToggleGroup, { 'aria-label': 'Style', defaultValue: 'bold' }, () =>
          h(Toggle, { asChild: true, value: 'bold' }, () => h('button', { type: 'button' }, 'Bold')),
        ),
      ]),
    );
    await nextTick();
    const radio = screen.getByRole('radio');
    await userEvent.click(radio);
    expect(radio.getAttribute('aria-checked')).toBe('false');
    screen.getByRole<HTMLFormElement>('form').reset();
    await nextTask();
    await nextTick();
    expect(radio.getAttribute('aria-checked')).toBe('true');
  });

  it.each([
    { name: 'a native button', props: {} },
    { name: 'another element', props: { as: 'span' } },
  ])('keeps the tabindex of the author outside a group on $name', ({ props }) => {
    mountView(() => h(Toggle, { ...props, tabindex: '-1' }, () => 'Bold'));
    expect(toggle().getAttribute('tabindex')).toBe('-1');
  });

  it('logs one error without an accessible name in development, none with a name', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mountView(() => h(Toggle));
    await nextFrame();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('CocoKits:');
    cleanup();
    error.mockClear();
    mountView(() => h(Toggle, { 'aria-label': 'Bold' }));
    await nextFrame();
    expect(error).not.toHaveBeenCalled();
  });

  it('exposes its element', () => {
    mountView(() => h(Toggle, { 'aria-label': 'Bold' }));
    expect(screen.getByRole('button').classList.contains('cck-toggle')).toBe(true);
  });
});
