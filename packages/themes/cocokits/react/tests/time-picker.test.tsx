// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimePicker as BaseTimePicker } from '@cocokits/react/time-picker';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { TimePicker, type TimePickerRootProps } from '../src/index';
import { themed } from './helpers';

beforeEach(() => {
  // jsdom has no Popover API and no scrollIntoView, which the open list uses.
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = () => undefined;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const options = cocokitsThemeConfig.components['time-picker'];
const example = (props: Partial<TimePickerRootProps> = {}): ReactElement => (
  <TimePicker.Root aria-label="Start" interval="1h" {...props} />
);
const root = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>('.cck-time-picker');
  if (!element) throw new Error('no .cck-time-picker');
  return element;
};

describe('theme time picker', () => {
  it('has a displayName on the themed root and shares the base parts', () => {
    expect(TimePicker.Root.displayName).toBe('TimePicker.Root');
    expect(Object.keys(TimePicker).sort()).toEqual(Object.keys(BaseTimePicker).sort());
    for (const part of Object.keys(BaseTimePicker).filter((name) => name !== 'Root') as Exclude<
      keyof typeof BaseTimePicker,
      'Root'
    >[]) {
      expect(TimePicker[part]).toBe(BaseTimePicker[part]);
    }
  });

  it('renders the config default on the root', () => {
    const { container } = render(themed(example()));
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  it('moves size to data-size for every value, on the root only', () => {
    for (const value of options.size.values) {
      const { container, unmount } = render(themed(example({ size: value })));
      expect(root(container).getAttribute('data-size')).toBe(value);
      expect(container.querySelectorAll('[data-size]')).toHaveLength(1);
      unmount();
    }
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(example({ size: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });

  it('lets a provider override win over the default, and the own prop over the override', () => {
    const overrides = { 'time-picker': { size: 'lg' } } as const;
    const first = render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {example()}
      </ThemeProvider>,
    );
    expect(root(first.container).getAttribute('data-size')).toBe('lg');
    first.unmount();
    const second = render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {example({ size: 'sm' })}
      </ThemeProvider>,
    );
    expect(root(second.container).getAttribute('data-size')).toBe('sm');
  });

  it('renders data-indicator on the open list, checkmark by default and none on request', async () => {
    const user = userEvent.setup();
    const first = render(themed(example()));
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findByRole('listbox')).getAttribute('data-indicator')).toBe('checkmark');
    expect(document.querySelectorAll('[data-indicator]')).toHaveLength(1);
    first.unmount();
    render(themed(example({ indicator: 'none' })));
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findByRole('listbox')).getAttribute('data-indicator')).toBe('none');
  });

  it('draws the theme clock in the trigger', () => {
    render(themed(example()));
    expect(screen.getByRole('combobox').querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('clock');
  });

  it('renders no theme attribute without a provider', () => {
    const { container } = render(example());
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });

  it('keeps the base behaviour: the group, the combobox and native props on the root', () => {
    const { container } = render(themed(example({ className: 'wide' })));
    expect(root(container).getAttribute('role')).toBe('group');
    expect(root(container).classList.contains('wide')).toBe(true);
    expect(screen.getByRole('combobox').getAttribute('aria-haspopup')).toBe('listbox');
  });
});
