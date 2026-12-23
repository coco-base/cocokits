// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Alert as BaseAlert } from '@cocokits/react/alert';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { renderToString } from 'react-dom/server';
import { Alert } from '../src/index';
import { html, themed } from './helpers';

afterEach(cleanup);

const alert = (): HTMLElement => screen.getByTestId('alert');
const { variant, color, size } = cocokitsThemeConfig.components.alert;

describe('theme Alert', () => {
  it('renders the config defaults, the class, the role and the text', () => {
    render(themed(<Alert.Root data-testid="alert">Saved</Alert.Root>));
    expect(alert().tagName).toBe('DIV');
    expect(alert().getAttribute('data-variant')).toBe('soft');
    expect(alert().getAttribute('data-cck-color')).toBe('neutral');
    expect(alert().getAttribute('data-size')).toBe('md');
    expect(alert().className).toBe('cck-alert');
    expect(alert().getAttribute('role')).toBe('alert');
    expect(alert().textContent).toBe('Saved');
  });

  it.each([
    ['variant', 'data-variant', variant.values],
    ['color', 'data-cck-color', color.values],
    ['size', 'data-size', size.values],
  ] as const)('moves %s to every value', (option, attribute, values) => {
    for (const value of values) {
      render(themed(<Alert.Root data-testid="alert" {...{ [option]: value }} />));
      expect(alert().getAttribute(attribute)).toBe(value);
      cleanup();
    }
  });

  it('removes an attribute with null', () => {
    render(themed(<Alert.Root data-testid="alert" variant={null} />));
    expect(alert().hasAttribute('data-variant')).toBe(false);
    expect(alert().getAttribute('data-size')).toBe('md');
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ alert: { variant: 'outline', size: 'lg' } }}>
        <Alert.Root data-testid="alert" size="sm" />
      </ThemeProvider>,
    );
    expect(alert().getAttribute('data-variant')).toBe('outline');
    expect(alert().getAttribute('data-size')).toBe('sm');
  });

  it('keeps the base role prop', () => {
    render(themed(<Alert.Root data-testid="alert" role="none" />));
    expect(alert().hasAttribute('role')).toBe(false);
  });

  it('shares the base parts and gives the parts their classes', () => {
    expect(Alert.Icon).toBe(BaseAlert.Icon);
    expect(Alert.Actions).toBe(BaseAlert.Actions);
    render(
      themed(
        <Alert.Root data-testid="alert">
          <Alert.Icon data-testid="icon" />
          <Alert.Content>
            <Alert.Title data-testid="title">T</Alert.Title>
            <Alert.Description data-testid="description">D</Alert.Description>
          </Alert.Content>
        </Alert.Root>,
      ),
    );
    expect(screen.getByTestId('icon').className).toBe('cck-alert__icon');
    expect(screen.getByTestId('title').className).toBe('cck-alert__title');
    expect(screen.getByTestId('description').className).toBe('cck-alert__description');
  });

  it('renders the same attributes on the server', () => {
    const markup = html(<Alert.Root variant="solid" color="danger" size="sm" />);
    expect(markup).toContain('data-variant="solid"');
    expect(markup).toContain('data-cck-color="danger"');
    expect(markup).toContain('data-size="sm"');
    expect(renderToString(<Alert.Root />)).not.toContain('data-variant');
  });
});
