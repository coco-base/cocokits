// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider, createComponentConfig, useLocale } from '../src/index';

interface PageConfig {
  readonly title?: string | undefined;
  readonly labels?: { readonly open?: string | undefined } | undefined;
}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    readonly page?: PageConfig | undefined;
  }
}

const { ConfigProvider: PageProvider, useConfig } = createComponentConfig('page', {
  title: 'Built-in',
  labels: { open: 'Open' },
});

function Page({ locale }: { readonly locale?: string | undefined }): ReactElement {
  const config = useConfig();
  const resolved = useLocale(locale);
  return <p data-locale={resolved}>{`${config.title}:${config.labels.open ?? ''}`}</p>;
}

const app = (locale?: string): ReactElement => (
  <ConfigProvider locale="de-DE" page={{ title: 'App', labels: { open: 'Offnen' } }}>
    <PageProvider title="Own">
      <Page locale={locale} />
    </PageProvider>
  </ConfigProvider>
);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('config on the server and the client', () => {
  it('renders the resolved texts and locale without a window', () => {
    const html = renderToString(app());
    expect(html).toContain('data-locale="de-DE"');
    expect(html).toContain('>Own:Offnen<');
  });

  it('renders the same without any provider', () => {
    expect(renderToString(<Page />)).toContain('data-locale="en-US"');
    expect(renderToString(<Page />)).toContain('>Built-in:Open<');
  });

  for (const strict of [false, true]) {
    it(`hydrates the server markup with no warning${strict ? ' in StrictMode' : ''}`, async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const node = (locale?: string): ReactElement => (strict ? <StrictMode>{app(locale)}</StrictMode> : app(locale));
      const container = document.createElement('div');
      container.innerHTML = renderToString(node());
      document.body.append(container);
      const before = container.innerHTML;
      await act(async () => {
        hydrateRoot(container, node());
        await Promise.resolve();
      });
      expect(container.innerHTML).toBe(before);
      expect(error).not.toHaveBeenCalled();
      container.remove();
    });
  }
});
