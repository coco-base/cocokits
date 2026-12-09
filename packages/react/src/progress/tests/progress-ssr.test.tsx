// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Progress } from '../index';
import { Example } from './fixtures';

describe('Progress on the server', () => {
  it('imports in plain Node without window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof Progress.Root).toBe('function');
  });

  it('renders the filled markup: name link, value, text and the percent variable', () => {
    const html = renderToString(<Example id="up" value={42} />);
    expect(html).toContain('class="cck-progress"');
    expect(html).toContain('id="up"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-labelledby="up-label"');
    expect(html).toContain('aria-valuenow="42"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('aria-valuetext="42%"');
    expect(html).toContain('style="--progress-percent:42%"');
    expect(html).toContain('<span class="cck-progress__label" id="up-label">Upload</span>');
    expect(html).toContain('<span class="cck-progress__value" aria-hidden="true">42%</span>');
  });

  it('renders an indeterminate progress without a value, text or variable', () => {
    const html = renderToString(<Example id="up" />);
    expect(html).toContain('data-indeterminate=""');
    expect(html).not.toContain('aria-valuenow');
    expect(html).not.toContain('aria-valuetext');
    expect(html).not.toContain('style=');
    expect(html).toContain('<span class="cck-progress__value" aria-hidden="true" data-indeterminate=""></span>');
  });

  it('prints the text of the app-wide locale', () => {
    const html = renderToString(
      <ConfigProvider locale="de-DE" progress={{ format: { style: 'percent', maximumFractionDigits: 1 } }}>
        <Example id="up" value={42.5} />
      </ConfigProvider>,
    );
    expect(html).toContain('aria-valuetext="42,5\u00a0%"');
  });
});
