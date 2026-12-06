// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Skeleton } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const skeleton = (): HTMLElement => screen.getByTestId('skeleton');
const { shape, animation } = cocokitsThemeConfig.components.skeleton;

describe('theme Skeleton', () => {
  it('renders the config defaults, the class and aria-hidden', () => {
    render(themed(<Skeleton data-testid="skeleton" />));
    expect(skeleton().tagName).toBe('SPAN');
    expect(skeleton().getAttribute('data-shape')).toBe('text');
    expect(skeleton().getAttribute('data-animation')).toBe('pulse');
    expect(skeleton().className).toBe('cck-skeleton');
    expect(skeleton().getAttribute('aria-hidden')).toBe('true');
  });

  it.each([
    ['shape', 'data-shape', shape.values],
    ['animation', 'data-animation', animation.values],
  ] as const)('moves %s to every value', (option, attribute, values) => {
    for (const value of values) {
      render(themed(<Skeleton data-testid="skeleton" {...{ [option]: value }} />));
      expect(skeleton().getAttribute(attribute)).toBe(value);
      cleanup();
    }
  });

  it('removes an attribute with null', () => {
    render(themed(<Skeleton data-testid="skeleton" shape={null} animation={null} />));
    expect(skeleton().hasAttribute('data-shape')).toBe(false);
    expect(skeleton().hasAttribute('data-animation')).toBe(false);
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ skeleton: { animation: 'none', shape: 'circle' } }}>
        <Skeleton data-testid="skeleton" />
        <Skeleton data-testid="own" shape="rectangle" />
      </ThemeProvider>,
    );
    expect(skeleton().getAttribute('data-shape')).toBe('circle');
    expect(skeleton().getAttribute('data-animation')).toBe('none');
    expect(screen.getByTestId('own').getAttribute('data-shape')).toBe('rectangle');
  });

  it('renders no theme data-* without a theme provider', () => {
    render(<Skeleton data-testid="skeleton" />);
    expect(skeleton().hasAttribute('data-shape')).toBe(false);
    expect(skeleton().hasAttribute('data-animation')).toBe(false);
  });
});
