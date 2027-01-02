// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Checkbox,
  ProgressIndicator,
  ProgressRoot,
  ProgressTrack,
  ProgressValue,
  Radio,
  SelectRoot,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  Switch,
  TabNavLink,
  TabNavRoot,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
  Textarea,
} from '../src/index';
import { item, selectParts } from './select-parts';
import { themed } from './helpers';

beforeEach(() => {
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const tabs = (props: Record<string, unknown>): VNode =>
  h(TabsRoot as Component, props, () => [
    h(TabsList, { 'aria-label': 'Account settings' }, () => [
      h(TabsTrigger, { value: 'account' }, () => 'Account'),
      h(TabsTrigger, { value: 'password' }, () => 'Password'),
    ]),
    h(TabsContent, { value: 'account' }, () => 'Change your name.'),
    h(TabsContent, { value: 'password' }, () => 'Change your password.'),
  ]);

describe('theme tabs composition', () => {
  it('forwards as, renders the own dir and flips the arrow keys', async () => {
    const { container } = render(themed(() => tabs({ as: 'section', dir: 'rtl' })));
    const root = container.querySelector('.cck-tabs');
    expect(root?.localName).toBe('section');
    expect(root?.getAttribute('dir')).toBe('rtl');
    screen.getByRole('tab', { name: 'Account' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Password' }).getAttribute('aria-selected')).toBe('true');
  });

  it('renders a div and no dir attribute by default', () => {
    const { container } = render(themed(() => tabs({})));
    const root = container.querySelector('.cck-tabs');
    expect(root?.localName).toBe('div');
    expect(root?.hasAttribute('dir')).toBe(false);
  });
});

describe('theme select composition', () => {
  it('forwards the own dir to the root and the portaled list', async () => {
    const { container } = render(themed(() => h(SelectRoot as Component, { dir: 'rtl' }, () => selectParts())));
    expect(container.querySelector('.cck-select')?.getAttribute('dir')).toBe('rtl');
    await userEvent.click(screen.getByRole('combobox'));
    const list = await screen.findByRole('listbox');
    expect(list.closest('[popover]')?.getAttribute('dir')).toBe('rtl');
  });
});

describe('theme tab nav composition', () => {
  it('forwards as and lets aria-label fall through to the element', () => {
    const { container } = render(
      themed(() =>
        h(TabNavRoot as Component, { as: 'div', 'aria-label': 'Project' }, () =>
          h(TabNavLink, { href: '#a', active: true }, () => 'A'),
        ),
      ),
    );
    const root = container.querySelector('.cck-tab-nav');
    expect(root?.localName).toBe('div');
    expect(root?.getAttribute('aria-label')).toBe('Project');
  });

  it('renders a nav by default', () => {
    render(
      themed(() =>
        h(TabNavRoot as Component, { 'aria-label': 'Project' }, () =>
          h(TabNavLink, { href: '#a', active: true }, () => 'A'),
        ),
      ),
    );
    expect(screen.getByRole('navigation', { name: 'Project' }).localName).toBe('nav');
  });
});

describe('theme tabs default-value and slot props', () => {
  it('forwards default-value and stays uncontrolled when the consumer binds no model', async () => {
    const update = vi.fn();
    render(themed(() => tabs({ defaultValue: 'password', 'onUpdate:modelValue': update })));
    expect(screen.getByRole('tab', { name: 'Password' }).getAttribute('aria-selected')).toBe('true');
    await userEvent.click(screen.getByRole('tab', { name: 'Account' }));
    expect(update).toHaveBeenCalledWith('account');
    expect(screen.getByRole('tab', { name: 'Account' }).getAttribute('aria-selected')).toBe('true');
  });

  it("ignores default-value and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(themed(() => tabs({ modelValue: 'account', defaultValue: 'password', 'onUpdate:modelValue': update })));
    expect(screen.getByRole('tab', { name: 'Account' }).getAttribute('aria-selected')).toBe('true');
    await userEvent.click(screen.getByRole('tab', { name: 'Password' }));
    expect(update).toHaveBeenCalledWith('password');
    expect(screen.getByRole('tab', { name: 'Password' }).getAttribute('aria-selected')).toBe('true');
  });

  it('starts local state from a model prop bound without a listener', async () => {
    render(themed(() => tabs({ modelValue: 'account', defaultValue: 'password' })));
    expect(screen.getByRole('tab', { name: 'Account' }).getAttribute('aria-selected')).toBe('true');
    await userEvent.click(screen.getByRole('tab', { name: 'Password' }));
    expect(screen.getByRole('tab', { name: 'Password' }).getAttribute('aria-selected')).toBe('true');
  });

  it('passes the slot props of the root through its own default slot', async () => {
    const seen: (string | undefined)[] = [];
    render(
      themed(() =>
        h(TabsRoot as Component, null, {
          default: (slot: { modelValue: string | undefined }) => {
            seen.push(slot.modelValue);
            return [
              h(TabsList, { 'aria-label': 'x' }, () => [
                h(TabsTrigger, { value: 'a' }, () => 'A'),
                h(TabsTrigger, { value: 'b' }, () => 'B'),
              ]),
              h(TabsContent, { value: 'a' }, () => 'a'),
              h(TabsContent, { value: 'b' }, () => 'b'),
            ];
          },
        }),
      ),
    );
    await nextTick();
    expect(seen.at(-1)).toBe('a');
    await userEvent.click(screen.getByRole('tab', { name: 'B' }));
    expect(seen.at(-1)).toBe('b');
  });
});

describe('theme select default-value, default-open and slot props', () => {
  const select = (props: Record<string, unknown>, options?: (slot: unknown) => VNode[]): VNode =>
    h(SelectRoot as Component, props, { default: options ?? (() => selectParts()) });

  it('forwards default-value and stays uncontrolled when the consumer binds no model', async () => {
    const update = vi.fn();
    render(themed(() => select({ defaultValue: 'Pizza', 'onUpdate:modelValue': update })));
    expect(screen.getByRole('combobox').textContent).toContain('Pizza');
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Cake' }));
    expect(update).toHaveBeenCalledWith('Cake');
    await waitFor(() => {
      expect(screen.getByRole('combobox').textContent).toContain('Cake');
    });
  });

  it('forwards default-open', async () => {
    render(themed(() => select({ defaultOpen: true })));
    expect(await screen.findByRole('listbox')).toBeTruthy();
  });

  it("ignores default-value and keeps the user's pick when the model is bound", async () => {
    const update = vi.fn();
    render(themed(() => select({ modelValue: 'Cake', defaultValue: 'Pizza', 'onUpdate:modelValue': update })));
    expect(screen.getByRole('combobox').textContent).toContain('Cake');
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Pizza' }));
    expect(update).toHaveBeenCalledWith('Pizza');
    expect(screen.getByRole('combobox').textContent).toContain('Pizza');
  });

  it('passes the slot props of the root through its own default slot', async () => {
    const seen: { modelValue: unknown; open: boolean }[] = [];
    render(
      themed(() =>
        select({ defaultValue: 'Pizza' }, (slot) => {
          seen.push(slot as { modelValue: unknown; open: boolean });
          return selectParts({ items: () => [item('Cake')] });
        }),
      ),
    );
    await userEvent.click(screen.getByRole('combobox'));
    await waitFor(() => {
      expect(seen.at(-1)).toEqual({ modelValue: 'Pizza', open: true });
    });
  });
});

describe('theme control default values', () => {
  it('Checkbox: forwards defaultChecked and stays uncontrolled beside a listener', async () => {
    const update = vi.fn();
    render(themed(() => h(Checkbox, { defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'A' })));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
    await userEvent.click(screen.getByRole<HTMLInputElement>('checkbox'));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
    expect(update).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("Checkbox: ignores defaultChecked and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(
      themed(() =>
        h(Checkbox, { modelValue: false, defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'A' }),
      ),
    );
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
    await userEvent.click(screen.getByRole<HTMLInputElement>('checkbox'));
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
  });

  it('Checkbox: starts local state from a model bound without a listener', async () => {
    render(themed(() => h(Checkbox, { modelValue: true, defaultChecked: false, 'aria-label': 'A' })));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(true);
    await userEvent.click(screen.getByRole<HTMLInputElement>('checkbox'));
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false);
  });

  const slider = (props: Record<string, unknown>): VNode =>
    h(SliderRoot, { 'aria-label': 'Volume', ...props }, () =>
      h(SliderTrack, null, () => [h(SliderRange), h(SliderThumb)]),
    );

  it('Slider: forwards defaultValue and stays uncontrolled beside a listener', async () => {
    const update = vi.fn();
    render(themed(() => slider({ defaultValue: 40, 'onUpdate:modelValue': update })));
    const input = screen.getByRole<HTMLInputElement>('slider');
    expect(input.value).toBe('40');
    input.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(input.value).toBe('41');
    expect(update).toHaveBeenCalledExactlyOnceWith(41);
  });

  it("Slider: ignores defaultValue and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(themed(() => slider({ modelValue: 10, defaultValue: 40, 'onUpdate:modelValue': update })));
    const input = screen.getByRole<HTMLInputElement>('slider');
    expect(input.value).toBe('10');
    input.focus();
    await userEvent.keyboard('{ArrowRight}');
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith(11);
    expect(input.value).toBe('11');
  });

  it('Slider: emits valueCommit once per key', async () => {
    const commit = vi.fn();
    render(themed(() => slider({ defaultValue: 40, onValueCommit: commit })));
    screen.getByRole<HTMLInputElement>('slider').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(commit).toHaveBeenCalledExactlyOnceWith(41);
  });

  it('Switch: forwards defaultChecked and stays uncontrolled beside a listener', async () => {
    const update = vi.fn();
    render(themed(() => h(Switch, { defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'A' })));
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(true);
    await userEvent.click(screen.getByRole<HTMLInputElement>('switch'));
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(false);
    expect(update).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("Switch: ignores defaultChecked and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(
      themed(() =>
        h(Switch, { modelValue: false, defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'A' }),
      ),
    );
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(false);
    await userEvent.click(screen.getByRole<HTMLInputElement>('switch'));
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(true);
  });

  it('Switch: starts local state from a model bound without a listener', async () => {
    render(themed(() => h(Switch, { modelValue: true, defaultChecked: false, 'aria-label': 'A' })));
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(true);
    await userEvent.click(screen.getByRole<HTMLInputElement>('switch'));
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(false);
  });

  it('Radio: forwards defaultChecked and stays uncontrolled beside a listener', async () => {
    const update = vi.fn();
    render(
      themed(() => [
        h(Radio, { name: 'plan', defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'Free' }),
        h(Radio, { name: 'plan', 'aria-label': 'Pro' }),
      ]),
    );
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Free' }).checked).toBe(true);
    await userEvent.click(screen.getByRole('radio', { name: 'Pro' }));
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Free' }).checked).toBe(false);
    expect(update).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("Radio: ignores defaultChecked and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(
      themed(() =>
        h(Radio, { modelValue: false, defaultChecked: true, 'onUpdate:modelValue': update, 'aria-label': 'A' }),
      ),
    );
    expect(screen.getByRole<HTMLInputElement>('radio').checked).toBe(false);
    await userEvent.click(screen.getByRole<HTMLInputElement>('radio'));
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByRole<HTMLInputElement>('radio').checked).toBe(true);
  });

  it('Radio: starts local state from a model bound without a listener', async () => {
    render(
      themed(() => [
        h(Radio, { name: 'plan', modelValue: true, defaultChecked: false, 'aria-label': 'Free' }),
        h(Radio, { name: 'plan', 'aria-label': 'Pro' }),
      ]),
    );
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Free' }).checked).toBe(true);
    await userEvent.click(screen.getByRole('radio', { name: 'Pro' }));
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Free' }).checked).toBe(false);
  });

  it('Textarea: forwards defaultValue and stays uncontrolled beside a listener', async () => {
    const update = vi.fn();
    render(themed(() => h(Textarea, { defaultValue: 'Ada', 'onUpdate:modelValue': update })));
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('Ada');
    await userEvent.type(screen.getByRole<HTMLTextAreaElement>('textbox'), 'x');
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('Adax');
    expect(update).toHaveBeenCalledExactlyOnceWith('Adax');
  });

  it("Textarea: ignores defaultValue and keeps the user's change when the model is bound", async () => {
    const update = vi.fn();
    render(themed(() => h(Textarea, { modelValue: 'Bob', defaultValue: 'Ada', 'onUpdate:modelValue': update })));
    await userEvent.type(screen.getByRole<HTMLTextAreaElement>('textbox'), 'x');
    await nextTick();
    expect(update).toHaveBeenCalledExactlyOnceWith('Bobx');
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('Bobx');
  });

  it('Textarea: starts local state from a model bound without a listener', async () => {
    render(themed(() => h(Textarea, { modelValue: 'Bob', defaultValue: 'Ada' })));
    await userEvent.type(screen.getByRole<HTMLTextAreaElement>('textbox'), 'x');
    expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('Bobx');
  });
});

describe('theme progress composition', () => {
  it('forwards as, the value and the name to the base root', () => {
    const { container } = render(
      themed(() =>
        h(ProgressRoot, { as: 'div', value: 42, 'aria-label': 'Upload' }, () => [
          h(ProgressTrack, null, () => h(ProgressIndicator)),
          h(ProgressValue),
        ]),
      ),
    );
    const root = container.querySelector('.cck-progress');
    expect(root?.localName).toBe('div');
    expect(root?.getAttribute('role')).toBe('progressbar');
    expect(root?.getAttribute('aria-valuenow')).toBe('42');
    expect(root?.getAttribute('aria-label')).toBe('Upload');
    expect(container.querySelector('.cck-progress__value')?.textContent).toBe('42%');
  });

  it('is indeterminate without a value', () => {
    const { container } = render(themed(() => h(ProgressRoot, { 'aria-label': 'Busy' })));
    const root = container.querySelector('.cck-progress');
    expect(root?.localName).toBe('span');
    expect(root?.hasAttribute('data-indeterminate')).toBe(true);
    expect(root?.hasAttribute('aria-valuenow')).toBe(false);
  });
});
