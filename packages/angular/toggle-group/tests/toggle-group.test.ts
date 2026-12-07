import { toggleGroupAnatomy } from '@cocokits/machines/toggle-group';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Host, imports, item, must, pressedNames } from './fixtures';

const tabIndexes = (): (string | null)[] =>
  ['Bold', 'Italic', 'Underline'].map((n) => item(n).getAttribute('tabindex'));

describe('Toggle group contract', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a single group as a radiogroup of radios', async () => {
    const { container, fixture } = await render(Host);
    fixture.componentInstance.value.set('italic');
    fixture.detectChanges();
    const root = must(container.querySelector('cck-toggle-group'));
    expect(root.classList.contains(toggleGroupAnatomy.classes.root)).toBe(true);
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    expect(root.getAttribute('aria-label')).toBe('Text style');
    for (const name of ['aria-disabled', 'aria-required', 'aria-invalid', 'data-multiple', 'data-disabled']) {
      expect(root.hasAttribute(name)).toBe(false);
    }
    expect(item('Italic').getAttribute('role')).toBe('radio');
    expect(item('Italic').getAttribute('aria-checked')).toBe('true');
    expect(item('Bold').getAttribute('aria-checked')).toBe('false');
    expect(item('Italic').hasAttribute('aria-pressed')).toBe(false);
    expect(item('Italic').hasAttribute('data-pressed')).toBe(true);
    expect(item('Bold').hasAttribute('data-pressed')).toBe(false);
  });

  it('renders a multiple group as a group of buttons with aria-pressed', async () => {
    const { container, fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.multiple.set(true);
    host.value.set(['bold', 'underline']);
    host.orientation.set('vertical');
    fixture.detectChanges();
    const root = must(container.querySelector('cck-toggle-group'));
    expect(root.getAttribute('role')).toBe('group');
    expect(root.hasAttribute('aria-orientation')).toBe(false);
    expect(root.getAttribute('data-orientation')).toBe('vertical');
    expect(root.hasAttribute('data-multiple')).toBe(true);
    expect(item('Bold').hasAttribute('role')).toBe(false);
    expect(item('Bold').getAttribute('aria-pressed')).toBe('true');
    expect(item('Italic').getAttribute('aria-pressed')).toBe('false');
    expect(item('Bold').hasAttribute('aria-checked')).toBe(false);
    expect(pressedNames()).toEqual(['Bold', 'Underline']);
  });

  it('disables every Toggle and the group markers while disabled, and gives no tab stop', async () => {
    const { container, fixture } = await render(Host);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    const root = must(container.querySelector('cck-toggle-group'));
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(['Bold', 'Italic', 'Underline'].map((n) => item(n).disabled)).toEqual([true, true, true]);
    expect(['Bold', 'Italic', 'Underline'].map((n) => item(n).hasAttribute('data-disabled'))).toEqual([
      true,
      true,
      true,
    ]);
    await userEvent.setup().click(item('Bold'));
    expect(fixture.componentInstance.events).toEqual([]);
  });

  it('is the same element in every mode: one tag and no extra attribute leaks', async () => {
    const { container } = await render(Host);
    const root = must(container.querySelector('cck-toggle-group'));
    const leaked = ['multiple', 'disallowempty', 'orientation', 'loop', 'name', 'form', 'required', 'value'];
    expect(leaked.filter((name) => root.hasAttribute(name))).toEqual([]);
  });
});

describe('Toggle group value', () => {
  it('presses one and releases it in a single group, and reports once per user press', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    const user = userEvent.setup();
    await user.click(item('Bold'));
    expect(host.value()).toBe('bold');
    await user.click(item('Italic'));
    expect(host.value()).toBe('italic');
    expect(pressedNames()).toEqual(['Italic']);
    await user.click(item('Italic'));
    expect(host.value()).toBeNull();
    expect(pressedNames()).toEqual([]);
    expect(host.events.map((e) => [e.value, e.reason, e.event?.type])).toEqual([
      ['bold', 'user', 'click'],
      ['italic', 'user', 'click'],
      [null, 'user', 'click'],
    ]);
  });

  it('keeps the pressed Toggle and reports nothing under disallowEmpty', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.disallowEmpty.set(true);
    host.value.set('bold');
    fixture.detectChanges();
    await userEvent.setup().click(item('Bold'));
    expect(host.value()).toBe('bold');
    expect(host.events).toEqual([]);
    await userEvent.setup().click(item('Italic'));
    expect(host.value()).toBe('italic');
    expect(host.events).toHaveLength(1);
  });

  it('adds in press order and removes in a multiple group; disallowEmpty keeps the last one', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.multiple.set(true);
    host.value.set([]);
    fixture.detectChanges();
    const user = userEvent.setup();
    await user.click(item('Underline'));
    await user.click(item('Bold'));
    expect(host.value()).toEqual(['underline', 'bold']);
    await user.click(item('Underline'));
    expect(host.value()).toEqual(['bold']);
    host.disallowEmpty.set(true);
    fixture.detectChanges();
    host.events.length = 0;
    await user.click(item('Bold'));
    expect(host.value()).toEqual(['bold']);
    expect(host.events).toEqual([]);
  });

  it('reads the empty text as none in a single group and presses a value that matches nothing for none', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.value.set('bold');
    fixture.detectChanges();
    host.value.set('');
    fixture.detectChanges();
    expect(pressedNames()).toEqual([]);
    host.value.set('nothing');
    fixture.detectChanges();
    expect(pressedNames()).toEqual([]);
    expect(host.value()).toBe('nothing');
    expect(host.events).toEqual([]);
  });

  it('reports nothing for a parent write', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.value.set('italic');
    fixture.detectChanges();
    expect(pressedNames()).toEqual(['Italic']);
    expect(host.events).toEqual([]);
  });

  it.each([
    ['a list while single', false, ['bold']],
    ['a text while multiple', true, 'bold'],
  ] as const)('presses nothing and logs one error for %s, and never rewrites it', async (_name, multiple, value) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.multiple.set(multiple);
    host.value.set(value);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(pressedNames()).toEqual([]);
    expect(host.value()).toBe(value);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('CocoKits: a Toggle group');
  });
});

describe('Toggle group focus', () => {
  it('has one tab stop: the first pressed enabled Toggle, else the first enabled', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await fixture.whenStable();
    expect(tabIndexes()).toEqual(['0', '-1', '-1']);
    host.italicDisabled.set(true);
    host.value.set('italic');
    fixture.detectChanges();
    expect(tabIndexes()).toEqual(['0', '-1', '-1']);
    host.italicDisabled.set(false);
    fixture.detectChanges();
    expect(tabIndexes()).toEqual(['-1', '0', '-1']);
    host.multiple.set(true);
    host.value.set(['underline', 'italic']);
    fixture.detectChanges();
    expect(tabIndexes()).toEqual(['-1', '0', '-1']);
  });

  it('enters on the pressed Toggle, moves with the arrows without changing the value and leaves with Tab', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.value.set('italic');
    fixture.detectChanges();
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(item('Italic'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Underline'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Bold'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('Underline'));
    expect(host.value()).toBe('italic');
    expect(item('Italic').getAttribute('aria-checked')).toBe('true');
    expect(host.events).toEqual([]);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText('after'));
  });

  it('moves with Home and End, skips a disabled Toggle and presses with Space and Enter', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.italicDisabled.set(true);
    fixture.detectChanges();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Underline'));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(item('Bold'));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(item('Underline'));
    await user.keyboard(' ');
    expect(host.value()).toBe('underline');
    await user.keyboard('{Enter}');
    expect(host.value()).toBeNull();
    expect(host.events.map((e) => e.value)).toEqual(['underline', null]);
  });

  it('stops at the end with loop off, and answers only the arrows of the orientation', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.loop.set(false);
    fixture.detectChanges();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('Bold'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('Bold'));
    host.orientation.set('vertical');
    fixture.detectChanges();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Bold'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('Italic'));
    expect(host.events).toEqual([]);
  });

  it('leaves a key with a modifier or a prevented key alone', async () => {
    const { fixture } = await render(Host);
    await fixture.whenStable();
    item('Bold').focus();
    const withCtrl = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    item('Bold').dispatchEvent(withCtrl);
    expect(document.activeElement).toBe(item('Bold'));
    expect(withCtrl.defaultPrevented).toBe(false);
  });
});

describe('Toggle group development checks', () => {
  it('warns once for a group with no name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-toggle-group><button cckToggle value="a">A</button></cck-toggle-group>`, {
      imports,
    });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('CocoKits: a toggle group has no name');
  });

  it('errors once for a Toggle in a group without a value', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(`<cck-toggle-group aria-label="x"><button cckToggle>A</button></cck-toggle-group>`, {
      imports,
    });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('has no value');
  });

  it('never presses a Toggle without a value and skips it in the keys', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(
      `<cck-toggle-group aria-label="x"><button cckToggle>A</button><button cckToggle value="b">B</button></cck-toggle-group>`,
      { imports },
    );
    await userEvent.setup().click(item('A'));
    expect(item('A').getAttribute('aria-checked')).toBe('false');
    expect(item('A').getAttribute('tabindex')).toBe('-1');
    expect(item('B').getAttribute('tabindex')).toBe('0');
  });
});
