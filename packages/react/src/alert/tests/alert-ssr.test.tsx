// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { defineThemeConfig } from '@cocokits/shared';
import { Alert } from '../index';
import { FullAlert } from './fixtures';

describe('Alert on the server', () => {
  it('imports in plain Node without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof Alert.Root).toBe('function');
  });

  it('renders every class, the role and aria-hidden, with no inline style', () => {
    const html = renderToString(<FullAlert />);
    for (const name of ['', '__icon', '__content', '__title', '__description', '__actions']) {
      expect(html).toContain(`class="cck-alert${name}"`);
    }
    expect(html).toContain('role="alert"');
    expect(html).toContain('<span class="cck-alert__icon" aria-hidden="true"');
    expect(html).not.toContain('style=');
  });

  it('leaves the role out for none', () => {
    expect(renderToString(<Alert.Root role="none" />)).toBe('<div class="cck-alert"></div>');
  });

  it('renders the theme options', () => {
    const themeConfig = defineThemeConfig({
      name: 'test',
      components: {
        alert: { size: { attrName: 'size', values: ['sm', 'md'], default: 'md' } },
      },
    });
    const html = renderToString(
      <ThemeProvider themeConfig={themeConfig}>
        <Alert.Root />
      </ThemeProvider>,
    );
    expect(html).toContain('data-size="md"');
  });
});
