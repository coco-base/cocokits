// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { Skeleton } from '../index';
import { testThemeConfig } from './fixtures';

describe('Skeleton on the server', () => {
  it('imports in plain Node without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof Skeleton).toBe('function');
  });

  it('renders the span with the class and aria-hidden', () => {
    expect(renderToString(<Skeleton />)).toBe('<span class="cck-skeleton" aria-hidden="true"></span>');
  });

  it('renders the theme options into the markup, with no inline style or id', () => {
    const html = renderToString(
      <ThemeProvider themeConfig={testThemeConfig}>
        <Skeleton />
      </ThemeProvider>,
    );
    expect(html).toContain('class="cck-skeleton"');
    expect(html).toContain('data-shape="text"');
    expect(html).toContain('data-animation="pulse"');
    expect(html).not.toContain('style=');
    expect(html).not.toContain('id=');
  });
});
