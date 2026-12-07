// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { toggleMeta } from '@cocokits/machines/toggle';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { nextFrame } from '../../internal/tests/choice-helpers';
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

  it('follows a parent write without reporting it, and shows the parent value when it refuses a change', async () => {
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
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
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
