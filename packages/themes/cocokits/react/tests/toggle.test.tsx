// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Toggle, ToggleGroup } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const toggle = (): HTMLElement => screen.getByRole('button');
const { variant, color, size } = cocokitsThemeConfig.components.toggle;

describe('theme Toggle', () => {
  it('renders the config defaults', () => {
    render(themed(<Toggle>Bold</Toggle>));
    expect(toggle().getAttribute('data-variant')).toBe('outline');
    expect(toggle().getAttribute('data-cck-color')).toBe('neutral');
    expect(toggle().getAttribute('data-size')).toBe('md');
    expect(toggle().className).toContain('cck-toggle');
  });

  it.each(variant.values)('moves data-variant to %s', (value) => {
    render(themed(<Toggle variant={value}>Bold</Toggle>));
    expect(toggle().getAttribute('data-variant')).toBe(value);
  });

  it.each(color.values)('moves data-cck-color to %s', (value) => {
    render(themed(<Toggle color={value}>Bold</Toggle>));
    expect(toggle().getAttribute('data-cck-color')).toBe(value);
  });

  it.each(size.values)('moves data-size to %s', (value) => {
    render(themed(<Toggle size={value}>Bold</Toggle>));
    expect(toggle().getAttribute('data-size')).toBe(value);
  });

  it('removes the attribute for null', () => {
    render(themed(<Toggle variant={null}>Bold</Toggle>));
    expect(toggle().hasAttribute('data-variant')).toBe(false);
  });
});

describe('theme ToggleGroup', () => {
  it('renders only the default variant until it is given an option', () => {
    render(themed(<ToggleGroup aria-label="Style" />));
    const group = screen.getByRole('radiogroup');
    expect(group.getAttribute('data-variant')).toBe('joined');
    expect(group.hasAttribute('data-size')).toBe(false);
    expect(group.hasAttribute('data-cck-color')).toBe(false);
  });

  it('renders its options and hands them to its Toggles', () => {
    render(
      themed(
        <ToggleGroup aria-label="Style" size="lg" color="info">
          <Toggle value="bold">Bold</Toggle>
        </ToggleGroup>,
      ),
    );
    expect(screen.getByRole('radiogroup').getAttribute('data-size')).toBe('lg');
    expect(screen.getByRole('radiogroup').getAttribute('data-cck-color')).toBe('info');
    expect(screen.getByRole('radio').getAttribute('data-size')).toBe('lg');
    expect(screen.getByRole('radio').getAttribute('data-cck-color')).toBe('info');
  });
});

describe('theme ToggleGroup variant', () => {
  it('renders segmented and does not hand it to its Toggles', () => {
    render(
      themed(
        <ToggleGroup aria-label="Style" variant="segmented">
          <Toggle value="bold">Bold</Toggle>
        </ToggleGroup>,
      ),
    );
    expect(screen.getByRole('radiogroup').getAttribute('data-variant')).toBe('segmented');
    expect(screen.getByRole('radio').getAttribute('data-variant')).toBe('outline');
  });

  it('keeps the own variant of a Toggle', () => {
    render(
      themed(
        <ToggleGroup aria-label="Style" variant="joined">
          <Toggle value="bold" variant="basic">
            Bold
          </Toggle>
        </ToggleGroup>,
      ),
    );
    expect(screen.getByRole('radio').getAttribute('data-variant')).toBe('basic');
  });

  it('removes the attribute for null', () => {
    render(themed(<ToggleGroup aria-label="Style" variant={null} />));
    expect(screen.getByRole('radiogroup').hasAttribute('data-variant')).toBe(false);
  });
});
