// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { toggleGroupMeta } from '@cocokits/machines/toggle-group';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextFrame } from '../../internal/tests/choice-helpers';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../index';
import { groupView, mountView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const toggles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toggle')];
const toggle = (name: string): HTMLElement => {
  const found = toggles().find((item) => item.textContent === name);
  if (!found) throw new Error(`No Toggle named ${name}`);
  return found;
};
const pressed = (): string[] =>
  toggles().flatMap((item) =>
    item.getAttribute('aria-checked') === 'true' || item.getAttribute('aria-pressed') === 'true'
      ? [item.textContent]
      : [],
  );
const tabStops = (): string[] => toggles().flatMap((item) => (item.tabIndex === 0 ? [item.textContent] : []));
const press = (event: string, key: string): KeyboardEvent => {
  const keydown = new KeyboardEvent(event, { key, bubbles: true, cancelable: true });
  document.activeElement?.dispatchEvent(keydown);
  return keydown;
};

describe('ToggleGroup roles and attributes', () => {
  it('is a radiogroup of radios with aria-checked while single', () => {
    mountView(
      groupView({ group: { defaultValue: 'center', required: true, disabled: true, orientation: 'vertical' } }),
    );
    const root = screen.getByRole('radiogroup');
    expect(root.className).toBe('cck-toggle-group');
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    expect(root.getAttribute('aria-required')).toBe('true');
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.getAttribute('data-orientation')).toBe('vertical');
    expect(root.hasAttribute('data-multiple')).toBe(false);
    for (const item of toggles()) {
      expect(item.getAttribute('role')).toBe('radio');
      expect(item.hasAttribute('aria-pressed')).toBe(false);
      expect(item.hasAttribute('data-disabled')).toBe(true);
    }
    expect(toggle('Center').getAttribute('aria-checked')).toBe('true');
    expect(toggle('Left').getAttribute('aria-checked')).toBe('false');
  });

  it('is a group of buttons with aria-pressed while multiple', () => {
    mountView(groupView({ group: { multiple: true, defaultValue: ['left'] } }));
    const root = screen.getByRole('group', { name: 'Alignment' });
    expect(root.hasAttribute('aria-orientation')).toBe(false);
    expect(root.hasAttribute('aria-required')).toBe(false);
    expect(root.hasAttribute('data-multiple')).toBe(true);
    for (const item of toggles()) {
      expect(item.hasAttribute('role')).toBe(false);
      expect(item.hasAttribute('aria-checked')).toBe(false);
    }
    expect(toggle('Left').getAttribute('aria-pressed')).toBe('true');
    expect(toggle('Left').hasAttribute('data-pressed')).toBe(true);
  });

  it('renders only the data attributes of the meta', () => {
    mountView(groupView({ group: { required: true, disabled: true, multiple: true, touched: true } }));
    const root = screen.getByRole('group');
    const rendered = root.getAttributeNames().filter((name) => name.startsWith('data-'));
    expect(rendered.sort()).toEqual([...toggleGroupMeta.dataAttrs.root].sort());
    expect(root.tagName).toBe(toggleGroupMeta.defaultElements?.root?.toUpperCase());
  });

  it('renders the element of as and merges onto a child with asChild', () => {
    mountView(groupView({ group: { as: 'section' } }));
    expect(screen.getByRole('radiogroup').tagName).toBe('SECTION');
    cleanup();
    mountView(() =>
      h(ToggleGroup, { asChild: true, 'aria-label': 'Alignment' }, () =>
        h(
          'fieldset',
          { class: 'mine' },
          h(Toggle, { value: 'a' }, () => 'A'),
        ),
      ),
    );
    const root = screen.getByRole('radiogroup');
    expect(root.tagName).toBe('FIELDSET');
    expect(root.classList.contains('cck-toggle-group')).toBe(true);
    expect(root.classList.contains('mine')).toBe(true);
  });
});

describe('ToggleGroup value', () => {
  it('presses the Toggle of defaultValue, switches in single mode, and clears on a second press', async () => {
    const updates: unknown[] = [];
    mountView(groupView({ group: { defaultValue: 'left', 'onUpdate:modelValue': (v: unknown) => updates.push(v) } }));
    expect(pressed()).toEqual(['Left']);
    await userEvent.click(toggle('Center'));
    expect(pressed()).toEqual(['Center']);
    await userEvent.click(toggle('Center'));
    expect(pressed()).toEqual([]);
    expect(updates).toEqual(['center', null]);
  });

  it('keeps the order of the presses with multiple', async () => {
    const updates: unknown[] = [];
    mountView(groupView({ group: { multiple: true, 'onUpdate:modelValue': (v: unknown) => updates.push(v) } }));
    await userEvent.click(toggle('Right'));
    await userEvent.click(toggle('Left'));
    await userEvent.click(toggle('Right'));
    expect(updates).toEqual([['right'], ['right', 'left'], ['left']]);
    expect(pressed()).toEqual(['Left']);
  });

  it('forbids emptying the group with disallowEmpty and reports nothing', async () => {
    const updates: unknown[] = [];
    mountView(
      groupView({
        group: { disallowEmpty: true, defaultValue: 'left', 'onUpdate:modelValue': (v: unknown) => updates.push(v) },
      }),
    );
    await userEvent.click(toggle('Left'));
    expect(pressed()).toEqual(['Left']);
    expect(updates).toEqual([]);
  });

  it('reads an empty text as none in single mode and a value that matches no Toggle presses nothing', () => {
    mountView(groupView({ group: { modelValue: '', 'onUpdate:modelValue': () => undefined } }));
    expect(pressed()).toEqual([]);
    cleanup();
    mountView(groupView({ group: { modelValue: 'nope', 'onUpdate:modelValue': () => undefined } }));
    expect(pressed()).toEqual([]);
  });

  it('follows a parent write without reporting it, and shows a press at once over a value the parent keeps', async () => {
    const value = ref<string | null>('left');
    const updates: unknown[] = [];
    mountView(() =>
      h(
        ToggleGroup,
        {
          modelValue: value.value,
          'aria-label': 'Alignment',
          'onUpdate:modelValue': (v: unknown) => updates.push(v),
        },
        () => ['left', 'right'].map((entry) => h(Toggle, { key: entry, value: entry }, () => entry)),
      ),
    );
    value.value = 'right';
    await nextTick();
    expect(pressed()).toEqual(['right']);
    expect(updates).toEqual([]);
    await userEvent.click(toggle('left'));
    expect(updates).toEqual(['left']);
    await nextTick();
    expect(pressed()).toEqual(['left']);
  });

  it('ignores the own state of a Toggle in a group and emits nothing from it', async () => {
    const own = vi.fn();
    mountView(() =>
      h(ToggleGroup, { 'aria-label': 'A', defaultValue: 'a' }, () => [
        h(Toggle, { value: 'a', defaultPressed: false, 'onUpdate:modelValue': own }, () => 'A'),
        h(Toggle, { value: 'b', defaultPressed: true, 'onUpdate:modelValue': own }, () => 'B'),
      ]),
    );
    expect(pressed()).toEqual(['A']);
    await userEvent.click(toggle('B'));
    expect(own).not.toHaveBeenCalled();
    expect(pressed()).toEqual(['B']);
  });

  it('logs one error for a value of the wrong shape and never rewrites it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const updates: unknown[] = [];
    mountView(groupView({ group: { modelValue: ['left'], 'onUpdate:modelValue': (v: unknown) => updates.push(v) } }));
    await nextTick();
    expect(pressed()).toEqual([]);
    expect(error.mock.calls.filter(([text]) => String(text).includes('ToggleGroup'))).toHaveLength(1);
    expect(updates).toEqual([]);
  });
});

describe('ToggleGroup keys and tab stop', () => {
  it('has one tab stop: the first pressed enabled Toggle, else the first enabled one', async () => {
    mountView(groupView({ group: { defaultValue: 'center' } }));
    await nextTick();
    expect(tabStops()).toEqual(['Center']);
    cleanup();
    mountView(groupView({ disabled: ['left'] }));
    await nextTick();
    expect(tabStops()).toEqual(['Center']);
    cleanup();
    mountView(groupView({ group: { disabled: true } }));
    await nextTick();
    expect(tabStops()).toEqual([]);
  });

  it('moves focus with the arrows of the axis, wraps, and never changes the value', async () => {
    const updates: unknown[] = [];
    mountView(
      groupView({
        group: { defaultValue: 'left', 'onUpdate:modelValue': (v: unknown) => updates.push(v) },
        disabled: ['center'],
      }),
    );
    await nextTick();
    toggle('Left').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Right'));
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Left'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(toggle('Right'));
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(toggle('Left'));
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(toggle('Right'));
    expect(pressed()).toEqual(['Left']);
    expect(updates).toEqual([]);
  });

  it('presses with Space and Enter', async () => {
    mountView(groupView());
    await nextTick();
    toggle('Left').focus();
    await userEvent.keyboard(' ');
    expect(pressed()).toEqual(['Left']);
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(pressed()).toEqual(['Center']);
  });

  it('stops at the end with loop false, uses the vertical axis, and leaves the other axis alone', async () => {
    mountView(groupView({ group: { loop: false, orientation: 'vertical' } }));
    await nextTick();
    toggle('Right').focus();
    expect(press('keydown', 'ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(toggle('Right'));
    expect(press('keydown', 'ArrowRight').defaultPrevented).toBe(false);
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(toggle('Center'));
  });

  it('ignores a key with a modifier', async () => {
    mountView(groupView());
    await nextTick();
    toggle('Left').focus();
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    expect(document.activeElement).toBe(toggle('Left'));
  });
});

describe('ToggleGroup development checks', () => {
  it('warns once for a group with no name and not with one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => h(ToggleGroup, null, () => h(Toggle, { value: 'a' }, () => 'A')));
    await nextFrame();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('CocoKits:');
    cleanup();
    warn.mockClear();
    mountView(groupView());
    await nextFrame();
    expect(warn).not.toHaveBeenCalled();
  });

  it('logs one error for a Toggle without a value in a group', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mountView(() =>
      h(ToggleGroup, { 'aria-label': 'A' }, () => [h(Toggle, null, () => 'A'), h(Toggle, { value: 'b' }, () => 'B')]),
    );
    await nextFrame();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('no value');
    expect(tabStops()).toEqual(['B']);
  });
});
