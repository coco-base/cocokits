// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatePicker as BaseDatePicker, DateRangePicker as BaseDateRangePicker } from '@cocokits/react/date-picker';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { DatePicker, DateRangePicker, FormField } from '../src/index';
import { themed } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const root = (): HTMLElement => screen.getByTestId('root');
const size = (value?: string | null): { size?: 'sm' } => (value === undefined ? {} : { size: value as 'sm' });

interface Row {
  readonly name: string;
  readonly displayName: string;
  readonly ui: (size?: string | null) => ReactElement;
  readonly base: ReactElement;
}

const rows: readonly Row[] = [
  {
    name: 'Date picker',
    displayName: 'DatePicker.Root',
    ui: (value) => <DatePicker.Root data-testid="root" aria-label="Birthday" {...size(value)} />,
    base: <BaseDatePicker.Root data-testid="root" aria-label="Birthday" />,
  },
  {
    name: 'Date range picker',
    displayName: 'DateRangePicker.Root',
    ui: (value) => <DateRangePicker.Root data-testid="root" aria-label="Trip" {...size(value)} />,
    base: <BaseDateRangePicker.Root data-testid="root" aria-label="Trip" />,
  },
];

describe.each(rows)('theme of the $name', ({ displayName, ui, base }) => {
  const values = cocokitsThemeConfig.components['date-picker'].size.values;
  const overrides = { 'date-picker': { size: 'lg' } };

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

  it('keeps the displayName and logs no console error', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(themed(ui()));
    expect(root().querySelectorAll('[role="spinbutton"]').length).toBeGreaterThan(0);
    expect(error).not.toHaveBeenCalled();
    expect(displayName).toMatch(/Picker\.Root$/);
  });
});

describe('the trigger icon of the Date picker', () => {
  it('names the calendar icon in the theme config', () => {
    expect(cocokitsThemeConfig.components['date-picker'].icons).toEqual({ triggerIcon: 'calendar' });
  });

  it('draws the theme calendar icon in the default layout', () => {
    const { container } = render(themed(<DatePicker.Root aria-label="Birthday" />));
    const icon = container.querySelector('.cck-date-picker__trigger-icon .cck-svg-icon');
    expect(icon?.getAttribute('data-icon')).toBe('calendar');
  });

  it('draws the own content of the author instead of the theme icon', () => {
    const { container } = render(
      themed(
        <DatePicker.Root aria-label="Birthday">
          <DatePicker.Field />
          <DatePicker.Trigger>
            <DatePicker.TriggerIcon>
              <b className="own-icon">?</b>
            </DatePicker.TriggerIcon>
          </DatePicker.Trigger>
        </DatePicker.Root>,
      ),
    );
    const part = container.querySelector('.cck-date-picker__trigger-icon');
    expect(part?.querySelector('.own-icon')).not.toBeNull();
    expect(part?.querySelector('.cck-svg-icon')).toBeNull();
  });
});

describe('the Date picker inside a FormField', () => {
  it('takes the size of the field', () => {
    render(
      themed(
        <FormField size="sm">
          <DatePicker.Root data-testid="root" aria-label="Birthday" />
        </FormField>,
      ),
    );
    expect(root().getAttribute('data-size')).toBe('sm');
  });
});
