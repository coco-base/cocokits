// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toggleGroupMeta } from '@cocokits/machines/toggle-group';
import { Toggle } from '../../toggle';
import { ToggleGroup, type ToggleGroupChangeDetails } from '../index';
import { must } from '../../internal/tests/choice-fixtures';
import { Example, pressedNames, type GroupValue } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const group = (): HTMLElement => screen.getByRole('radiogroup');
const toggles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toggle')];
const toggle = (name: string): HTMLElement => must(toggles().find((element) => element.textContent === name));
const tabStops = (): string[] =>
  toggles()
    .filter((element) => element.getAttribute('tabindex') === '0')
    .map((element) => element.textContent);

describe('ToggleGroup roles and attributes', () => {
  it('renders a radiogroup of radios for a single group', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ToggleGroup ref={ref} aria-label="Align" className="mine" defaultValue="b" orientation="vertical">
        <Toggle value="a">A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>,
    );
    const root = group();
    expect(root.localName).toBe(toggleGroupMeta.defaultElements?.root);
    expect(ref.current).toBe(root);
    expect(root.className).toBe('cck-toggle-group mine');
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    expect(root.getAttribute('data-orientation')).toBe('vertical');
    expect(root.hasAttribute('data-multiple')).toBe(false);
    expect(root.hasAttribute('name')).toBe(false);
    expect(root.hasAttribute('form')).toBe(false);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    expect(radios.some((radio) => radio.hasAttribute('aria-pressed'))).toBe(false);
    expect(radios[1]?.hasAttribute('data-pressed')).toBe(true);
  });

  it('renders a group of buttons with aria-pressed for multiple, and no aria-orientation', () => {
    render(
      <ToggleGroup aria-label="Format" multiple defaultValue={['a']}>
        <Toggle value="a">A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>,
    );
    const root = screen.getByRole('group');
    expect(root.hasAttribute('aria-orientation')).toBe(false);
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    expect(root.hasAttribute('data-multiple')).toBe(true);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(buttons.some((button) => button.hasAttribute('role'))).toBe(false);
  });

  it('marks a disabled group and disables every Toggle with no tab stop', () => {
    render(<Example disabled defaultValue="bold" />);
    expect(group().getAttribute('aria-disabled')).toBe('true');
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(toggles().every((element) => (element as HTMLButtonElement).disabled)).toBe(true);
    expect(tabStops()).toEqual([]);
  });
});

describe('ToggleGroup value', () => {
  it('presses in a single group, releases on a second press and reports the value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: GroupValue, details: ToggleGroupChangeDetails) => void>();
    render(<Example onValueChange={onValueChange} strictMode={false} />);
    await user.click(toggle('Bold'));
    expect(pressedNames(group())).toEqual(['Bold']);
    await user.click(toggle('Italic'));
    expect(pressedNames(group())).toEqual(['Italic']);
    await user.click(toggle('Italic'));
    expect(pressedNames(group())).toEqual([]);
    expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(['bold', 'italic', null]);
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe('user');
  });

  it('keeps the last pressed Toggle and reports nothing with disallowEmpty', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="bold" disallowEmpty onValueChange={onValueChange} />);
    await user.click(toggle('Bold'));
    expect(pressedNames(group())).toEqual(['Bold']);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(toggle('Italic'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('adds in press order and removes in a multiple group', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<(value: GroupValue, details: ToggleGroupChangeDetails) => void>();
    render(<Example multiple onValueChange={onValueChange} />);
    await user.click(toggle('Underline'));
    await user.click(toggle('Bold'));
    await user.click(toggle('Underline'));
    expect(onValueChange.mock.calls.map((call) => call[0])).toEqual([['underline'], ['underline', 'bold'], ['bold']]);
  });

  it('keeps the last Toggle of a multiple group with disallowEmpty', async () => {
    const onValueChange = vi.fn();
    render(<Example multiple disallowEmpty defaultValue={['bold']} onValueChange={onValueChange} />);
    await userEvent.click(toggle('Bold'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressedNames(screen.getByRole('group'))).toEqual(['Bold']);
  });

  it('a parent write reports nothing, and a press shows at once over a value the parent keeps', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value="bold" onValueChange={onValueChange} />);
    rerender(<Example value="italic" onValueChange={onValueChange} />);
    expect(pressedNames(group())).toEqual(['Italic']);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(toggle('Underline'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(pressedNames(group())).toEqual(['Underline']);
  });

  it('works controlled through state', async () => {
    function Bound(): ReactElement {
      const [value, setValue] = useState<string | null>(null);
      return (
        <>
          <ToggleGroup aria-label="Format" value={value} onValueChange={setValue}>
            <Toggle value="a">A</Toggle>
            <Toggle value="b">B</Toggle>
          </ToggleGroup>
          <output>{value ?? 'none'}</output>
        </>
      );
    }
    render(<Bound />);
    await userEvent.click(toggle('B'));
    expect(screen.getByRole('status').textContent).toBe('b');
  });

  it('reads an empty text as none and presses nothing for a value that matches no Toggle', () => {
    const { rerender } = render(<Example value="" />);
    expect(pressedNames(group())).toEqual([]);
    rerender(<Example value="missing" />);
    expect(pressedNames(group())).toEqual([]);
  });

  it('presses nothing and logs one error for a value of the wrong shape, and never rewrites it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const wrong = ['bold'] as unknown as string;
    const onValueChange = vi.fn();
    render(<Example value={wrong} onValueChange={onValueChange} strictMode={false} />);
    expect(pressedNames(group())).toEqual([]);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('CocoKits');
    await userEvent.click(toggle('Italic'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('ignores the own state of a Toggle in a group and reports nothing of its own', async () => {
    const onPressedChange = vi.fn();
    render(
      <ToggleGroup aria-label="Format">
        <Toggle value="a" pressed onPressedChange={onPressedChange}>
          A
        </Toggle>
        <Toggle value="b" defaultPressed>
          B
        </Toggle>
      </ToggleGroup>,
    );
    expect(pressedNames(group())).toEqual([]);
    await userEvent.click(toggle('A'));
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(pressedNames(group())).toEqual(['A']);
  });

  it('does not press a disabled Toggle', async () => {
    const onValueChange = vi.fn();
    render(<Example lockItalic onValueChange={onValueChange} />);
    await userEvent.click(toggle('Italic'));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('ToggleGroup focus and keys', () => {
  it('has one tab stop: the pressed Toggle, else the first enabled one', () => {
    const { rerender } = render(<Example />);
    expect(tabStops()).toEqual(['Bold']);
    rerender(<Example defaultValue="underline" key="other" />);
    expect(tabStops()).toEqual(['Underline']);
  });

  it('starts with the first enabled Toggle when the first is disabled', () => {
    render(
      <ToggleGroup aria-label="Format">
        <Toggle value="a" disabled>
          A
        </Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>,
    );
    expect(tabStops()).toEqual(['B']);
  });

  it('moves focus with the arrows of its axis, wraps, skips disabled ones and never changes the value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example lockItalic onValueChange={onValueChange} />);
    toggle('Bold').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Underline'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Bold'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(toggle('Underline'));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(toggle('Bold'));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(toggle('Underline'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(toggle('Underline'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(pressedNames(group())).toEqual([]);
  });

  it('uses the vertical arrows when vertical', async () => {
    const user = userEvent.setup();
    render(<Example orientation="vertical" />);
    toggle('Bold').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Bold'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(toggle('Italic'));
    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(toggle('Bold'));
  });

  it('stops at the ends without loop and moves the tab stop with the value, not the focus', async () => {
    const user = userEvent.setup();
    render(<Example loop={false} defaultValue="italic" />);
    toggle('Underline').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(toggle('Underline'));
    expect(tabStops()).toEqual(['Italic']);
  });

  it('presses the focused Toggle with Space and Enter, and ignores keys with a modifier', async () => {
    const user = userEvent.setup();
    render(<Example />);
    toggle('Bold').focus();
    await user.keyboard('{Control>}{ArrowRight}{/Control}');
    expect(document.activeElement).toBe(toggle('Bold'));
    await user.keyboard('{ArrowRight}');
    await user.keyboard(' ');
    expect(pressedNames(group())).toEqual(['Italic']);
    await user.keyboard('{Enter}');
    expect(pressedNames(group())).toEqual([]);
  });

  it('gives every Toggle a tabindex once the group registered them', () => {
    // The first render has no tabindex; the layout effect adds it before paint.
    render(<Example />);
    expect(toggles().every((element) => element.hasAttribute('tabindex'))).toBe(true);
  });
});

describe('ToggleGroup development checks', () => {
  const frame = (): Promise<void> =>
    new Promise((resolve) =>
      requestAnimationFrame(() => {
        resolve();
      }),
    );

  it('warns once for a group with no name and not for a named one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { unmount } = render(
      <ToggleGroup aria-label="Format">
        <Toggle value="a">A</Toggle>
      </ToggleGroup>,
    );
    await frame();
    expect(warn).not.toHaveBeenCalled();
    unmount();
    render(
      <ToggleGroup>
        <Toggle value="a">A</Toggle>
      </ToggleGroup>,
    );
    await frame();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('CocoKits');
  });

  it('logs one error for a Toggle in a group without a value', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ToggleGroup aria-label="Format">
        <Toggle>A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>,
    );
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('has no value');
  });

  it('never presses a Toggle without a value and skips it with the keys', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ToggleGroup aria-label="Format">
        <Toggle>A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>,
    );
    await user.click(toggle('A'));
    expect(pressedNames(group())).toEqual([]);
    expect(tabStops()).toEqual(['B']);
  });
});
