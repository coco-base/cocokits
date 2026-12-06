import { Component } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { must, texts } from '../../date-field/tests/fixtures';
import { CckTimeFieldImports, injectTimeFieldConfig, provideCckTimeFieldConfig } from '../index';

/** A block in another folder that reads the Time field config through the reader. */
@Component({
  selector: 'app-probe',
  template: `{{ config().hourCycle }}|{{ config().granularity }}|{{ config().labels?.hourPlaceholder }}`,
})
class Probe {
  readonly config = injectTimeFieldConfig();
}

const imports = [...CckTimeFieldImports, Probe];
const types = (root: Element): string[] =>
  Array.from(root.children).map((child) => (child as HTMLElement).dataset.type ?? '');
const field = (container: Element, index = 0): Element => must(container.querySelectorAll('cck-time-field')[index]);

describe('Time field config by level', () => {
  const app = provideCckConfig({
    locale: 'de-DE',
    timeField: { hourCycle: 12, granularity: 'second', labels: { hourPlaceholder: 'HH', minutePlaceholder: 'MM' } },
  });

  it('reads hourCycle, granularity and the labels from the app-wide key', async () => {
    const { container } = await render(`<cck-time-field aria-label="x" />`, { imports, providers: [app] });
    expect(types(field(container))).toEqual(['hour', 'literal', 'minute', 'literal', 'second', 'literal', 'dayPeriod']);
    expect(texts(field(container))[0]).toBe('HH');
  });

  it('lets a provider win over the app, and an input win over the provider', async () => {
    const { container } = await render(
      `<cck-time-field aria-label="x" /><cck-time-field aria-label="y" granularity="hour" [hourCycle]="24" [labels]="{ hourPlaceholder: 'h' }" />`,
      {
        imports,
        providers: [app, provideCckTimeFieldConfig({ granularity: 'minute', labels: { hourPlaceholder: 'P' } })],
      },
    );
    expect(types(field(container))).toEqual(['hour', 'literal', 'minute', 'literal', 'dayPeriod']);
    expect(texts(field(container))[0]).toBe('P');
    expect(types(field(container, 1)).filter((type) => type !== 'literal')).toEqual(['hour']);
    expect(texts(field(container, 1))[0]).toBe('h');
  });

  it('gives a reader in another folder the same hourCycle, granularity and labels as the field beside it', async () => {
    const { container } = await render(`<cck-time-field aria-label="x" /><app-probe />`, {
      imports,
      providers: [app, provideCckTimeFieldConfig({ granularity: 'minute' })],
    });
    expect(must(container.querySelector('app-probe')).textContent).toBe('12|minute|HH');
    expect(types(field(container))).toEqual(['hour', 'literal', 'minute', 'literal', 'dayPeriod']);
  });
});
