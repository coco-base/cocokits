// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { ThemeProvider } from '@cocokits/react-core';
import { defineThemeConfig } from '@cocokits/shared';
import { Calendar } from '../index';
import { Example, START, day, query } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    [calendarAnatomy.block]: {
      probe: {
        attrName: 'probe',
        values: ['on'],
        default: 'on',
        partNames: Object.keys(calendarAnatomy.parts) as never,
      },
      dayTone: { attrName: 'day-tone', values: ['holiday'], default: null, partNames: ['cellTrigger'] },
    },
  },
});

const holiday = (d: { iso: string }): { tone: string } | undefined =>
  d.iso === '2026-12-08' ? { tone: 'holiday' } : undefined;

describe('Calendar theme', () => {
  it('puts the theme attribute on every part', () => {
    render(
      <ThemeProvider themeConfig={themeConfig}>
        <Example dayConfig={(d) => (d.iso === '2026-12-08' ? { description: 'Holiday' } : undefined)} />
      </ThemeProvider>,
    );
    for (const className of Object.values(calendarAnatomy.classes)) {
      const element = document.querySelector(`.${className}`);
      expect(element?.getAttribute('data-probe'), className).toBe('on');
    }
  });

  it('renders no theme attribute without a theme', () => {
    render(<Example dayConfig={holiday} />);
    expect(document.querySelector('[data-probe], [data-day-tone]')).toBeNull();
  });

  it('renders the tone of the day config as the declared day tone, and only on that day', () => {
    render(
      <ThemeProvider themeConfig={themeConfig}>
        <Example dayConfig={holiday} />
      </ThemeProvider>,
    );
    expect(day('2026-12-08').getAttribute('data-day-tone')).toBe('holiday');
    expect(document.querySelectorAll('[data-day-tone]')).toHaveLength(1);
  });

  it('renders nothing for an undeclared tone and logs once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ThemeProvider themeConfig={themeConfig}>
        <Example dayConfig={(d) => (d.iso === '2026-12-08' ? { tone: 'sale' } : undefined)} />
      </ThemeProvider>,
    );
    expect(day('2026-12-08').hasAttribute('data-day-tone')).toBe(false);
    expect(error.mock.calls.filter((call) => String(call[0]).includes('"sale"'))).toHaveLength(1);
  });

  it('draws the icon of the default part icons, and your own content wins', () => {
    render(
      <Calendar.Root aria-label="Date" defaultFocusedValue={START}>
        <Calendar.Header>
          <Calendar.PrevTrigger />
          <Calendar.NextTrigger>Later</Calendar.NextTrigger>
        </Calendar.Header>
      </Calendar.Root>,
    );
    expect(query('.cck-calendar__prev-trigger').querySelector('svg')).not.toBeNull();
    expect(query('.cck-calendar__next-trigger').textContent).toBe('Later');
    expect(query('.cck-calendar__next-trigger').querySelector('svg')).toBeNull();
  });
});
