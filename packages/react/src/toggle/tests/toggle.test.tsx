// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toggleMeta } from '@cocokits/machines/toggle';
import { ToggleGroup } from '../../toggle-group';
import { Toggle, type ToggleChangeDetails, type ToggleRenderProps, type ToggleState } from '../index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const toggle = (name = 'Bold'): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name });

describe('Toggle alone', () => {
  it('renders a native button with the class, type and aria-pressed false', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Toggle ref={ref} className="mine" id="b">
        Bold
      </Toggle>,
    );
    const root = toggle();
    expect(root.localName).toBe(toggleMeta.defaultElements?.root);
    expect(ref.current).toBe(root);
    expect(root.className).toBe('cck-toggle mine');
    expect(root.type).toBe('button');
    expect(root.getAttribute('aria-pressed')).toBe('false');
    expect(root.hasAttribute('aria-checked')).toBe(false);
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('data-pressed')).toBe(false);
    expect(root.hasAttribute('value')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
  });

  it('flips on a click, Enter and Space and reports once per press', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn<(pressed: boolean, details: ToggleChangeDetails) => void>();
    render(
      <StrictMode>
        <Toggle onPressedChange={onPressedChange}>Bold</Toggle>
      </StrictMode>,
    );
    await user.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().hasAttribute('data-pressed')).toBe(true);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    expect(onPressedChange.mock.calls[0]?.[0]).toBe(true);
    expect(onPressedChange.mock.calls[0]?.[1].reason).toBe('user');
    toggle().focus();
    await user.keyboard('{Enter}');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    await user.keyboard(' ');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(onPressedChange).toHaveBeenCalledTimes(3);
  });

  it('starts from defaultPressed', () => {
    render(<Toggle defaultPressed>Bold</Toggle>);
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().hasAttribute('data-pressed')).toBe(true);
  });

  it('follows pressed with no report when the parent writes it, and shows a press at once', async () => {
    const onPressedChange = vi.fn();
    const { rerender } = render(
      <Toggle pressed={false} onPressedChange={onPressedChange}>
        Bold
      </Toggle>,
    );
    rerender(
      <Toggle pressed onPressedChange={onPressedChange}>
        Bold
      </Toggle>,
    );
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(onPressedChange).not.toHaveBeenCalled();
    await userEvent.click(toggle());
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });

  it('works controlled through state', async () => {
    function Bound(): ReactElement {
      const [pressed, setPressed] = useState(false);
      return (
        <Toggle pressed={pressed} onPressedChange={setPressed}>
          Bold
        </Toggle>
      );
    }
    render(<Bound />);
    await userEvent.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps the state when a click handler calls preventDefault', async () => {
    const onPressedChange = vi.fn();
    render(
      <Toggle
        onPressedChange={onPressedChange}
        onClick={(event) => {
          event.preventDefault();
        }}
      >
        Bold
      </Toggle>,
    );
    await userEvent.click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('does nothing while disabled and marks it', async () => {
    const onPressedChange = vi.fn();
    render(
      <Toggle disabled onPressedChange={onPressedChange}>
        Bold
      </Toggle>,
    );
    expect(toggle().disabled).toBe(true);
    expect(toggle().hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(toggle());
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('is disabled by a disabling fieldset', () => {
    render(
      <fieldset disabled>
        <Toggle>Bold</Toggle>
      </fieldset>,
    );
    expect(toggle().hasAttribute('data-disabled')).toBe(true);
  });

  it('does not write its own value on the element', () => {
    render(<Toggle value="bold">Bold</Toggle>);
    expect(toggle().hasAttribute('value')).toBe(false);
  });

  it('keeps the consumer attributes but never a state attribute of its own', () => {
    render(
      <Toggle aria-pressed="true" data-testid="x">
        Bold
      </Toggle>,
    );
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().getAttribute('data-testid')).toBe('x');
  });
});

describe('Toggle render and nativeButton', () => {
  it('passes the state to the function form of render', () => {
    const render$ = vi.fn((props: ToggleRenderProps, state: ToggleState) => (
      <button {...props} data-from="render" data-state={String(state.pressed)} />
    ));
    render(
      <Toggle defaultPressed render={render$}>
        Bold
      </Toggle>,
    );
    expect(render$.mock.calls[0]?.[1]).toEqual({ pressed: true, disabled: false });
    expect(toggle().getAttribute('data-from')).toBe('render');
  });

  it('passes the disabled state of a disabled group to the function form of render', () => {
    const render$ = vi.fn((props: ToggleRenderProps, state: ToggleState) => (
      <button {...props} data-state={String(state.disabled)} />
    ));
    render(
      <ToggleGroup aria-label="Style" disabled>
        <Toggle value="bold" render={render$}>
          Bold
        </Toggle>
      </ToggleGroup>,
    );
    const root = screen.getByText('Bold');
    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(root.getAttribute('data-state')).toBe('true');
  });

  it('renders the element given to render', () => {
    render(
      <Toggle render={<button data-element="yes" />} aria-label="Bold">
        B
      </Toggle>,
    );
    expect(toggle().getAttribute('data-element')).toBe('yes');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });

  it('gives a non-native element the button role, a tab stop and the keys', async () => {
    const user = userEvent.setup();
    render(
      <Toggle nativeButton={false} render={<span />}>
        Bold
      </Toggle>,
    );
    const root = screen.getByRole('button', { name: 'Bold' });
    expect(root.localName).toBe('span');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.hasAttribute('type')).toBe(false);
    root.focus();
    await user.keyboard('{Enter}');
    expect(root.getAttribute('aria-pressed')).toBe('true');
    await user.keyboard(' ');
    expect(root.getAttribute('aria-pressed')).toBe('false');
  });

  it('blocks a disabled non-native element, also for the consumer click', async () => {
    const onClick = vi.fn();
    render(
      <Toggle nativeButton={false} render={<span />} disabled onClick={onClick}>
        Bold
      </Toggle>,
    );
    const root = screen.getByRole('button', { name: 'Bold' });
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.getAttribute('tabindex')).toBe('-1');
    await userEvent.click(root);
    expect(root.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('Toggle development checks', () => {
  it('logs one error for a Toggle with no accessible name and none with a name', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { unmount } = render(<Toggle aria-label="Bold" />);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(error).not.toHaveBeenCalled();
    unmount();
    render(<Toggle />);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('CocoKits: a Toggle has no accessible name');
  });
});
