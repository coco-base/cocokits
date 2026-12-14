// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Toggle, ToggleGroup, type ToggleProps } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const { variant, color, size } = cocokitsThemeConfig.components.toggle;

function mountToggle(props: Partial<ToggleProps> = {}): HTMLElement {
  render(themed(() => h(Toggle, props, () => 'Bold')));
  return screen.getByRole('button');
}

describe('theme Toggle', () => {
  it('renders the config defaults', () => {
    const el = mountToggle();
    expect(el.getAttribute('data-variant')).toBe('outline');
    expect(el.getAttribute('data-cck-color')).toBe('neutral');
    expect(el.getAttribute('data-size')).toBe('md');
    expect(el.classList.contains('cck-toggle')).toBe(true);
  });

  it.each(variant.values)('moves data-variant to %s', (value) => {
    expect(mountToggle({ variant: value }).getAttribute('data-variant')).toBe(value);
  });

  it.each(color.values)('moves data-cck-color to %s', (value) => {
    expect(mountToggle({ color: value }).getAttribute('data-cck-color')).toBe(value);
  });

  it.each(size.values)('moves data-size to %s', (value) => {
    expect(mountToggle({ size: value }).getAttribute('data-size')).toBe(value);
  });

  it('removes the attribute for null', () => {
    expect(mountToggle({ variant: null }).hasAttribute('data-variant')).toBe(false);
  });
});

describe('theme ToggleGroup', () => {
  it('renders data-variant segmented and no size or color until it is given an option', () => {
    render(themed(() => h(ToggleGroup, { 'aria-label': 'Style' })));
    const group = screen.getByRole('radiogroup');
    expect(group.getAttribute('data-variant')).toBe('segmented');
    expect(group.hasAttribute('data-size')).toBe(false);
    expect(group.hasAttribute('data-cck-color')).toBe(false);
  });

  it('renders its options and hands them to its Toggles', () => {
    render(
      themed(() =>
        h(ToggleGroup, { 'aria-label': 'Style', size: 'lg', color: 'info' }, () =>
          h(Toggle, { value: 'bold' }, () => 'Bold'),
        ),
      ),
    );
    expect(screen.getByRole('radiogroup').getAttribute('data-size')).toBe('lg');
    expect(screen.getByRole('radiogroup').getAttribute('data-cck-color')).toBe('info');
    const toggle = screen.getByRole('radio');
    expect(toggle.getAttribute('data-size')).toBe('lg');
    expect(toggle.getAttribute('data-cck-color')).toBe('info');
  });

  it.each(['segmented', 'joined'] as const)('moves data-variant to %s', (value) => {
    render(themed(() => h(ToggleGroup, { 'aria-label': 'Style', variant: value })));
    expect(screen.getByRole('radiogroup').getAttribute('data-variant')).toBe(value);
  });

  it('removes data-variant for null', () => {
    render(themed(() => h(ToggleGroup, { 'aria-label': 'Style', variant: null })));
    expect(screen.getByRole('radiogroup').hasAttribute('data-variant')).toBe(false);
  });

  it('does not hand its variant down to its Toggles', () => {
    render(
      themed(() =>
        h(ToggleGroup, { 'aria-label': 'Style', variant: 'joined' }, () => h(Toggle, { value: 'bold' }, () => 'Bold')),
      ),
    );
    expect(screen.getByRole('radiogroup').getAttribute('data-variant')).toBe('joined');
    expect(screen.getByRole('radio').getAttribute('data-variant')).toBe('outline');
  });
});
