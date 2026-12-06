// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateField as BaseDateField } from '@cocokits/react/date-field';
import { TimeField as BaseTimeField } from '@cocokits/react/time-field';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { DateField, TimeField } from '../src/index';
import { themed } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const root = (): HTMLElement => screen.getByTestId('root');

interface Row {
  readonly name: 'date-field' | 'time-field';
  readonly displayName: string;
  readonly ui: (size?: string | null) => ReactElement;
  readonly base: ReactElement;
  readonly part: { readonly displayName: string };
}

const size = (value?: string | null): { size?: 'sm' } => (value === undefined ? {} : { size: value as 'sm' });

const rows: readonly Row[] = [
  {
    name: 'date-field',
    displayName: 'DateField.Root',
    ui: (value) => <DateField.Root data-testid="root" aria-label="Birthday" {...size(value)} />,
    base: <BaseDateField.Root data-testid="root" aria-label="Birthday" />,
    part: DateField.Segment,
  },
  {
    name: 'time-field',
    displayName: 'TimeField.Root',
    ui: (value) => <TimeField.Root data-testid="root" aria-label="Start" {...size(value)} />,
    base: <BaseTimeField.Root data-testid="root" aria-label="Start" />,
    part: TimeField.Segment,
  },
];

describe.each(rows)('theme $name', ({ name, displayName, ui, base, part }) => {
  const values = cocokitsThemeConfig.components[name].size.values;
  const overrides = { [name]: { size: 'lg' } };

  it('renders the config default on the root', () => {
    render(themed(ui()));
    expect(root().getAttribute('data-size')).toBe('md');
  });

  it.each(values)('moves data-size to %s', (value) => {
    render(themed(ui(value)));
    expect(root().getAttribute('data-size')).toBe(value);
  });

  it('removes the attribute with null', () => {
    render(themed(ui(null)));
    expect(root().hasAttribute('data-size')).toBe(false);
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {ui()}
      </ThemeProvider>,
    );
    expect(root().getAttribute('data-size')).toBe('lg');
    cleanup();
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {ui('sm')}
      </ThemeProvider>,
    );
    expect(root().getAttribute('data-size')).toBe('sm');
  });

  it('updates a mounted root: value, null, then undefined restores the default', () => {
    const { rerender } = render(themed(ui('lg')));
    const element = root();
    rerender(themed(ui(null)));
    expect(root()).toBe(element);
    expect(element.hasAttribute('data-size')).toBe(false);
    rerender(themed(ui(undefined)));
    expect(element.getAttribute('data-size')).toBe('md');
  });

  it('renders no theme data-* for a base without a theme provider', () => {
    render(base);
    expect(root().hasAttribute('data-size')).toBe(false);
  });

  it('renders the segments of the base and names itself, with no console error', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(themed(ui()));
    expect(root().querySelectorAll('[role="spinbutton"]').length).toBeGreaterThan(0);
    expect(error).not.toHaveBeenCalled();
    expect((name === 'date-field' ? DateField.Root : TimeField.Root).displayName).toBe(displayName);
    expect(part.displayName).toMatch(/Segment$/);
  });
});
