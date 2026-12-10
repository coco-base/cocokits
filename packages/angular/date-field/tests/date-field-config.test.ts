import { Component } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CCK_DATE_FIELD_CONFIG, CckDateFieldImports, injectDateFieldConfig, provideCckDateFieldConfig } from '../index';
import { must, segment, texts } from './fixtures';

/** A block in another folder that reads the Date field config through the reader. */
@Component({ selector: 'app-probe', template: `{{ labels()?.yearPlaceholder }}|{{ labels()?.empty }}` })
class Probe {
  readonly labels = (() => {
    const config = injectDateFieldConfig();
    return () => config().labels;
  })();
}

const template = (attrs = ''): string => `<cck-date-field aria-label="x" locale="en-US" ${attrs} /><app-probe />`;
const imports = [...CckDateFieldImports, Probe];

describe('Date field config by level', () => {
  it('uses the built-in texts without a config', async () => {
    const { container } = await render(template(), { imports });
    expect(texts(must(container.querySelector('cck-date-field')))).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
  });

  it('merges the labels one text at a time: instance, provider, app-wide key', async () => {
    const { container } = await render(template(`[labels]="{ yearPlaceholder: 'inst' }"`), {
      imports,
      providers: [
        provideCckConfig({
          dateField: { labels: { yearPlaceholder: 'app', dayPlaceholder: 'app-day', monthPlaceholder: 'app-month' } },
        }),
        provideCckDateFieldConfig({ labels: { dayPlaceholder: 'prov-day' } }),
      ],
    });
    expect(segment('year').textContent).toBe('inst');
    expect(segment('day').textContent).toBe('prov-day');
    expect(segment('month').textContent).toBe('app-month');
    expect(container.querySelector('app-probe')?.textContent).toContain('app');
  });

  it('lets a nearer provider win over one above it', async () => {
    @Component({
      selector: 'app-inner',
      imports: [...CckDateFieldImports],
      providers: [provideCckDateFieldConfig({ labels: { yearPlaceholder: 'inner' } })],
      template: `<cck-date-field aria-label="x" locale="en-US" />`,
    })
    class Inner {
      readonly name = 'inner';
    }
    await render(`<app-inner />`, {
      imports: [Inner],
      providers: [provideCckDateFieldConfig({ labels: { yearPlaceholder: 'outer', dayPlaceholder: 'outer-day' } })],
    });
    expect(segment('year').textContent).toBe('inner');
    expect(segment('day').textContent).toBe('outer-day');
  });

  it('reads a raw token value as the whole level', async () => {
    await render(template(), {
      imports,
      providers: [{ provide: CCK_DATE_FIELD_CONFIG, useValue: { labels: { monthPlaceholder: 'MM' } } }],
    });
    expect(segment('month').textContent).toBe('MM');
  });

  it('takes the locale from the app-wide config, and an input wins', async () => {
    const { container } = await render(
      `<cck-date-field aria-label="x" /><cck-date-field aria-label="y" locale="en-US" />`,
      {
        imports,
        providers: [provideCckConfig({ locale: 'de-DE' })],
      },
    );
    const [first, second] = Array.from(container.querySelectorAll('cck-date-field'));
    expect(must(first).children[0].getAttribute('data-type')).toBe('day');
    expect(must(second).children[0].getAttribute('data-type')).toBe('month');
  });

  it('gives the same config to a reader in another folder', async () => {
    const { container } = await render(template(), {
      imports,
      providers: [provideCckDateFieldConfig({ labels: { yearPlaceholder: 'jjjj', empty: 'Leer' } })],
    });
    expect(container.querySelector('app-probe')?.textContent).toBe('jjjj|Leer');
    expect(segment('year').textContent).toBe('jjjj');
  });
});
