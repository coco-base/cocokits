// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormField, NumberField } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const ui = (props: Record<string, unknown> = {}): ReactElement => (
  <NumberField.Root data-testid="root" {...props}>
    <NumberField.Input aria-label="Quantity" />
  </NumberField.Root>
);

const root = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>('[data-testid="root"]');
  if (!element) throw new Error('no root');
  return element;
};

describe('theme NumberField stepperLayout', () => {
  const { values } = cocokitsThemeConfig.components['number-field'].stepperLayout;

  it('renders split by default', () => {
    const { container } = render(themed(ui()));
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  it.each(values)('renders %s', (value) => {
    const { container } = render(themed(ui({ stepperLayout: value })));
    expect(root(container).getAttribute('data-stepper-layout')).toBe(value);
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(ui({ stepperLayout: null })));
    expect(root(container).hasAttribute('data-stepper-layout')).toBe(false);
  });

  it('lets an override apply when unset and the own prop win', () => {
    const overridden = (props: Record<string, unknown>): ReactElement => (
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ 'number-field': { stepperLayout: 'stacked' } }}>
        {ui(props)}
      </ThemeProvider>
    );
    expect(root(render(overridden({})).container).getAttribute('data-stepper-layout')).toBe('stacked');
    cleanup();
    expect(root(render(overridden({ stepperLayout: 'split' })).container).getAttribute('data-stepper-layout')).toBe(
      'split',
    );
  });

  it('keeps the FormField size on a stacked field', () => {
    const { container } = render(themed(<FormField size="sm">{ui({ stepperLayout: 'stacked' })}</FormField>));
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(root(container).getAttribute('data-stepper-layout')).toBe('stacked');
  });
});
