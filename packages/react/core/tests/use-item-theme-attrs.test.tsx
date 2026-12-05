// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineAnatomy, defineThemeConfig, type ThemeOptionValues } from '@cocokits/shared';
import { ThemeOptionsProvider, ThemeProvider, useItemThemeAttrs } from '../src/index';

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    calendar: {
      size: { attrName: 'size', values: ['sm', 'md'], default: 'md' },
      dayTone: { attrName: 'day-tone', values: ['soft', 'strong'], default: null, partNames: ['day'] },
    },
  },
});

const anatomy = defineAnatomy({
  block: 'calendar',
  parts: {
    root: { name: 'Root', description: 'The host.' },
    day: { name: 'Day', description: 'One day.' },
  },
});

function Day({ values }: { readonly values: ThemeOptionValues }): ReactElement {
  const attrs = useItemThemeAttrs(anatomy);
  return <i data-attrs={JSON.stringify(attrs('day', values))} />;
}

const attrsIn = (container: Element): Record<string, string> =>
  JSON.parse(container.querySelector('i')?.getAttribute('data-attrs') ?? '{}') as Record<string, string>;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('useItemThemeAttrs', () => {
  it('renders the data attribute of a declared value on the item part', () => {
    const { container } = render(
      <ThemeProvider themeConfig={themeConfig}>
        <Day values={{ dayTone: 'soft' }} />
      </ThemeProvider>,
    );
    expect(attrsIn(container)).toEqual({ 'data-day-tone': 'soft' });
  });

  it('renders nothing for a null value, and nothing without a theme', () => {
    const themed = render(
      <ThemeProvider themeConfig={themeConfig}>
        <Day values={{ dayTone: null }} />
      </ThemeProvider>,
    );
    expect(attrsIn(themed.container)).toEqual({});
    cleanup();
    const bare = render(<Day values={{ dayTone: 'soft' }} />);
    expect(attrsIn(bare.container)).toEqual({});
  });

  it('renders the same on the server', () => {
    const html = renderToStaticMarkup(
      <ThemeProvider themeConfig={themeConfig}>
        <Day values={{ dayTone: 'strong' }} />
      </ThemeProvider>,
    );
    expect(html).toContain('data-day-tone');
    expect(html).toContain('strong');
  });

  it('lets the item value win over the component own value', () => {
    const { container } = render(
      <ThemeProvider themeConfig={themeConfig}>
        <ThemeOptionsProvider componentName="calendar" options={{ dayTone: 'strong' }}>
          <Day values={{ dayTone: 'soft' }} />
        </ThemeOptionsProvider>
      </ThemeProvider>,
    );
    expect(attrsIn(container)).toEqual({ 'data-day-tone': 'soft' });
  });

  it('drops an undeclared value and logs one CocoKits error however often it renders', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const page = (): ReactElement => (
      <ThemeProvider themeConfig={themeConfig}>
        <Day values={{ dayTone: 'loud' }} />
      </ThemeProvider>
    );
    const { container, rerender } = render(page());
    rerender(page());
    rerender(page());
    expect(attrsIn(container)).toEqual({});
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits: .*"loud".*"dayTone"/);
  });
});
