// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { afterEach, describe, expect, it } from 'vitest';
import { Collapsible, type CollapsibleTogglePosition } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components.collapsible;
const make = (togglePosition?: CollapsibleTogglePosition | null) => (
  <Collapsible.Root togglePosition={togglePosition}>
    <Collapsible.Trigger>
      Details <Collapsible.Indicator />
    </Collapsible.Trigger>
    <Collapsible.Content>More details.</Collapsible.Content>
  </Collapsible.Root>
);
const rootOf = (container: Element): Element | null => container.querySelector('.cck-collapsible');

describe('themed Collapsible.Root', () => {
  it('renders the config default', () => {
    const { container } = render(themed(make()));
    expect(rootOf(container)?.getAttribute('data-toggle-position')).toBe('after');
  });

  it.each(options.togglePosition.values)('the togglePosition prop renders %s', (value) => {
    const { container } = render(themed(make(value)));
    expect(rootOf(container)?.getAttribute('data-toggle-position')).toBe(value);
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(make(null)));
    expect(rootOf(container)?.hasAttribute('data-toggle-position')).toBe(false);
  });

  it('lets the override win over the default and the prop over the override', () => {
    const overrides = { collapsible: { togglePosition: 'before' } };
    const withOverride = (ui: React.ReactElement) => (
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {ui}
      </ThemeProvider>
    );
    expect(rootOf(render(withOverride(make())).container)?.getAttribute('data-toggle-position')).toBe('before');
    cleanup();
    expect(rootOf(render(withOverride(make('after'))).container)?.getAttribute('data-toggle-position')).toBe('after');
  });

  it('renders no theme attribute without a theme provider', () => {
    const { container } = render(make());
    expect(rootOf(container)?.hasAttribute('data-toggle-position')).toBe(false);
  });

  it('draws chevron-down in the indicator', () => {
    const { container } = render(themed(make()));
    const icons = [...container.querySelectorAll('.cck-collapsible__indicator .cck-svg-icon')];
    expect(icons.map((icon) => icon.getAttribute('data-icon'))).toEqual(['chevron-down']);
  });
});
