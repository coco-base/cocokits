// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TimePickerContent as BaseTimePickerContent,
  type TimePickerOptionSelectedDetails,
} from '@cocokits/vue/time-picker';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { TimePickerContent, TimePickerRoot } from '../src/index';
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
  document.body.innerHTML = '';
});

const options = cocokitsThemeConfig.components['time-picker'];
const example = (props: Record<string, unknown> = {}): VNode =>
  h(TimePickerRoot as Component, { ariaLabel: 'Start', interval: '1h', ...props });
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-time-picker');
  if (!element) throw new Error('no .cck-time-picker');
  return element;
};

describe('theme time picker', () => {
  it('forwards optionSelected once per choice', async () => {
    const onOptionSelected = vi.fn();
    render(themed(() => example({ min: '09:00', max: '11:00', onOptionSelected })));
    await fireEvent.click(screen.getByRole('combobox'));
    await fireEvent.click(await screen.findByRole('option', { name: '10:00 AM' }));
    expect(onOptionSelected).toHaveBeenCalledTimes(1);
    const { value } = (onOptionSelected.mock.lastCall as [TimePickerOptionSelectedDetails])[0];
    expect([value.getHours(), value.getMinutes()]).toEqual([10, 0]);
  });

  it('shares the base parts', () => {
    expect(TimePickerContent).toBe(BaseTimePickerContent);
  });

  it('renders the config default on the root', () => {
    const { container } = render(themed(() => example()));
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  it('moves size to data-size for every value, on the root only', () => {
    for (const value of options.size.values) {
      const view = render(themed(() => example({ size: value })));
      expect(root(view.container).getAttribute('data-size')).toBe(value);
      expect(view.container.querySelectorAll('[data-size]')).toHaveLength(1);
      view.unmount();
    }
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(() => example({ size: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });

  it('lets a provider override win over the default, and the own prop over the override', () => {
    const overrides = { 'time-picker': { size: 'lg' } };
    expect(root(render(themed(() => example(), overrides)).container).getAttribute('data-size')).toBe('lg');
    cleanup();
    expect(root(render(themed(() => example({ size: 'sm' }), overrides)).container).getAttribute('data-size')).toBe(
      'sm',
    );
  });

  it('renders data-indicator on the open list, checkmark by default and none on request', async () => {
    render(themed(() => example()));
    await fireEvent.click(screen.getByRole('combobox'));
    expect((await screen.findByRole('listbox')).getAttribute('data-indicator')).toBe('checkmark');
    expect(document.querySelectorAll('[data-indicator]')).toHaveLength(1);
    cleanup();
    document.body.innerHTML = '';
    render(themed(() => example({ indicator: 'none' })));
    await fireEvent.click(screen.getByRole('combobox'));
    expect((await screen.findByRole('listbox')).getAttribute('data-indicator')).toBe('none');
  });

  it('draws the theme clock in the trigger', () => {
    render(themed(() => example()));
    expect(screen.getByRole('combobox').querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('clock');
  });

  it('keeps the base behaviour: the group, the combobox and native attributes on the root', () => {
    const { container } = render(themed(() => example({ class: 'wide' })));
    expect(root(container).getAttribute('role')).toBe('group');
    expect(root(container).classList.contains('wide')).toBe(true);
    expect(screen.getByRole('combobox').getAttribute('aria-haspopup')).toBe('listbox');
  });

  it('renders no theme attribute without a provider', () => {
    const { container } = render(example() as unknown as Component);
    expect(root(container).hasAttribute('data-size')).toBe(false);
  });
});
