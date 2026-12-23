import { Component, LOCALE_ID, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckConfig } from '@cocokits/angular-core';
import { progressAnatomy } from '@cocokits/machines/progress';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CCK_PROGRESS_CONFIG, CckProgress, CckProgressImports, provideCckProgressConfig } from '../index';

const imports = [...CckProgressImports];

function part(container: HTMLElement, selector: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`nothing matches ${selector}`);
  return el;
}

const frame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

describe('CckProgress', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders root, track, indicator, label and value with the classes and nesting of the anatomy', async () => {
    const { container } = await render(
      `<cck-progress [value]="42"><cck-progress-label>Storage</cck-progress-label><cck-progress-value /></cck-progress>`,
      { imports },
    );
    const root = part(container, '.cck-progress');
    expect(root.tagName).toBe('CCK-PROGRESS');
    expect(root.className).toBe(progressAnatomy.classes.root);
    expect(root.getAttribute('role')).toBe('progressbar');
    // The track and the indicator are drawn first, then the projected content.
    expect([...root.children].map((c) => c.className)).toEqual([
      'cck-progress__track',
      'cck-progress__label',
      'cck-progress__value',
    ]);
    const track = part(container, '.cck-progress__track');
    expect(track.tagName).toBe('SPAN');
    expect(track.children[0].className).toBe('cck-progress__indicator');
    expect(container.querySelectorAll('[role]')).toHaveLength(1);
    expect(part(container, '.cck-progress__value').getAttribute('aria-hidden')).toBe('true');
  });

  const states: [string, string, Record<string, string | null>][] = [
    ['no value', '', { now: null, percent: null, text: null, ind: '', done: null }],
    ['0', '[value]="0"', { now: '0', percent: '0%', text: '0%', ind: null, done: null }],
    ['42', '[value]="42"', { now: '42', percent: '42%', text: '42%', ind: null, done: null }],
    ['max', '[value]="100"', { now: '100', percent: '100%', text: '100%', ind: null, done: '' }],
    ['150', '[value]="150"', { now: '100', percent: '100%', text: '100%', ind: null, done: '' }],
  ];
  it.each(states)('writes the value attributes for %s', async (_name, binding, expected) => {
    const { container } = await render(
      `<cck-progress aria-label="x" ${binding}><cck-progress-label>x</cck-progress-label><cck-progress-value /></cck-progress>`,
      { imports },
    );
    const root = part(container, '.cck-progress');
    expect(root.getAttribute('aria-valuemin')).toBe('0');
    expect(root.getAttribute('aria-valuemax')).toBe('100');
    expect(root.getAttribute('aria-valuenow')).toBe(expected.now);
    expect(root.getAttribute('aria-valuetext')).toBe(expected.text);
    expect(root.getAttribute('style')).toBe(
      expected.percent === null ? null : `--progress-percent: ${expected.percent};`,
    );
    for (const cls of ['', '__track', '__indicator', '__label', '__value']) {
      const el = part(container, `.cck-progress${cls}`);
      expect(el.getAttribute('data-indeterminate')).toBe(expected.ind);
      expect(el.getAttribute('data-complete')).toBe(expected.done);
    }
    expect(part(container, '.cck-progress__value').textContent.trim()).toBe(expected.text ?? '');
  });

  it('keeps the author style beside the variable and ignores an author role or aria-valuenow', async () => {
    const { container } = await render(
      `<cck-progress aria-label="x" [value]="30" style="margin-top: 4px" role="meter" aria-valuenow="99" aria-valuetext="no"></cck-progress>`,
      { imports },
    );
    const root = part(container, '.cck-progress');
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--progress-percent')).toBe('30%');
    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.getAttribute('aria-valuenow')).toBe('30');
    expect(root.getAttribute('aria-valuetext')).toBe('30%');
  });

  it('computes the percent from min and max, a numeric text counts as a number', async () => {
    const { container } = await render(`<cck-progress aria-label="x" value="30" min="20" max="60" />`, { imports });
    const root = part(container, '.cck-progress');
    expect(root.getAttribute('aria-valuenow')).toBe('30');
    expect(root.getAttribute('aria-valuemin')).toBe('20');
    expect(root.getAttribute('aria-valuemax')).toBe('60');
    expect(root.style.getPropertyValue('--progress-percent')).toBe('25%');
  });

  it('warns once for a value that is not a number and for a bad range', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, fixture } = await render(`<cck-progress aria-label="x" [value]="v" [min]="10" [max]="5" />`, {
      imports,
      componentProperties: { v: Number.NaN },
    });
    fixture.detectChanges();
    const root = part(container, '.cck-progress');
    expect(root.hasAttribute('aria-valuenow')).toBe(false);
    expect(root.getAttribute('aria-valuemin')).toBe('10');
    expect(root.getAttribute('aria-valuemax')).toBe('110');
    const messages = warn.mock.calls.map(([m]) => String(m));
    expect(messages.filter((m) => m.includes('not a finite number'))).toHaveLength(1);
    expect(messages.filter((m) => m.includes('min and max'))).toHaveLength(1);
  });

  describe('name', () => {
    it('points at the label part by default', async () => {
      const { container } = await render(
        `<cck-progress id="p" [value]="1"><cck-progress-label>Storage</cck-progress-label></cck-progress>`,
        { imports },
      );
      expect(part(container, '.cck-progress').getAttribute('aria-labelledby')).toBe('p-label');
      expect(part(container, '.cck-progress__label').id).toBe('p-label');
    });

    it('uses aria-label without aria-labelledby', async () => {
      const { container } = await render(`<cck-progress aria-label="Storage" [value]="1" />`, { imports });
      const root = part(container, '.cck-progress');
      expect(root.getAttribute('aria-label')).toBe('Storage');
      expect(root.hasAttribute('aria-labelledby')).toBe(false);
    });

    it('uses the author aria-labelledby, with or without a label part', async () => {
      const { container } = await render(
        `<h2 id="h1">Title</h2><cck-progress id="p" aria-labelledby="h1" [value]="1"><cck-progress-label>x</cck-progress-label></cck-progress>`,
        { imports },
      );
      expect(part(container, '.cck-progress').getAttribute('aria-labelledby')).toBe('h1');
    });

    it('does not warn for a name or aria-hidden', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await render(
        `<cck-progress aria-label="a" [value]="1" /><cck-progress aria-hidden="true" /><cck-progress id="n" [value]="1"><cck-progress-label>Name</cck-progress-label></cck-progress>`,
        { imports },
      );
      await frame();
      expect(warn.mock.calls.filter(([m]) => String(m).includes('no accessible name'))).toHaveLength(0);
    });

    it('warns once when nothing names it', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await render(`<cck-progress [value]="1" />`, { imports });
      await frame();
      expect(warn.mock.calls.filter(([m]) => String(m).includes('no accessible name'))).toHaveLength(1);
    });
  });

  describe('value part', () => {
    it('follows a value change and is replaced by the author content', async () => {
      const { container, fixture } = await render(
        `<cck-progress aria-label="x" [value]="v()"><cck-progress-value /></cck-progress>
         <cck-progress aria-label="y" [value]="v()"><cck-progress-value>Step 3</cck-progress-value></cck-progress>`,
        { imports, componentProperties: { v: signal(10) } },
      );
      const values = container.querySelectorAll<HTMLElement>('.cck-progress__value');
      expect(values[0].textContent.trim()).toBe('10%');
      expect(values[1].textContent.trim()).toBe('Step 3');
      fixture.componentInstance.v.set(60);
      fixture.detectChanges();
      expect(values[0].textContent.trim()).toBe('60%');
      expect(values[1].textContent.trim()).toBe('Step 3');
      expect(container.querySelectorAll('.cck-progress')[1].getAttribute('aria-valuetext')).toBe('60%');
    });

    it('writes the text of getValueLabel and of format', async () => {
      const { container } = await render(
        `<cck-progress aria-label="a" [value]="3" [max]="5" [getValueLabel]="label"><cck-progress-value /></cck-progress>
         <cck-progress aria-label="b" [value]="12" [max]="50" [format]="unit"><cck-progress-value /></cck-progress>
         <cck-progress aria-label="c" [value]="42" [format]="percent"><cck-progress-value /></cck-progress>`,
        {
          imports,
          componentProperties: {
            label: (value: number, max: number) => `Step ${String(value)} of ${String(max)}`,
            unit: { style: 'unit', unit: 'megabyte' },
            percent: { style: 'percent', minimumFractionDigits: 1 },
          },
        },
      );
      const roots = container.querySelectorAll('.cck-progress');
      expect(roots[0].getAttribute('aria-valuetext')).toBe('Step 3 of 5');
      expect(roots[1].getAttribute('aria-valuetext')).toBe('12 MB');
      expect(roots[2].getAttribute('aria-valuetext')).toBe('42.0%');
    });
  });

  describe('config and locale', () => {
    const plain = `<cck-progress aria-label="x" [value]="42" />`;
    const app = provideCckConfig({ progress: { format: { style: 'percent', minimumFractionDigits: 1 } } });
    const local = provideCckProgressConfig({ format: { style: 'percent', minimumFractionDigits: 2 } });
    const raw = { provide: CCK_PROGRESS_CONFIG, useValue: { format: { style: 'unit', unit: 'percent' } } };
    const text = (container: HTMLElement): string | null =>
      part(container, '.cck-progress').getAttribute('aria-valuetext');

    it('reads format: the default', async () => {
      expect(text((await render(plain, { imports })).container)).toBe('42%');
    });
    it('reads format: the app-wide provider', async () => {
      expect(text((await render(plain, { imports, providers: [app] })).container)).toBe('42.0%');
    });
    it('reads format: the per-component provider over the app-wide one', async () => {
      expect(text((await render(plain, { imports, providers: [app, local] })).container)).toBe('42.00%');
    });
    it('reads format: the instance over both providers', async () => {
      const own = `<cck-progress aria-label="x" [value]="42" [format]="own" />`;
      const { container } = await render(own, {
        imports,
        providers: [app, local],
        componentProperties: { own: { style: 'percent', minimumFractionDigits: 3 } },
      });
      expect(text(container)).toBe('42.000%');
    });
    it('reads format: a raw token value is the whole config of its level', async () => {
      expect(text((await render(plain, { imports, providers: [raw] })).container)).toBe('42%');
    });

    const decimal = { style: 'decimal', minimumFractionDigits: 1 };
    it('reads locale: app-wide', async () => {
      const { container } = await render(`<cck-progress aria-label="x" [value]="42" [format]="f" />`, {
        imports,
        componentProperties: { f: decimal },
        providers: [provideCckConfig({ locale: 'de-DE' })],
      });
      expect(text(container)).toBe('42,0');
    });
    it('reads locale: the instance over the app-wide one', async () => {
      const { container } = await render(`<cck-progress aria-label="x" [value]="42" locale="en-US" [format]="f" />`, {
        imports,
        componentProperties: { f: decimal },
        providers: [provideCckConfig({ locale: 'de-DE' })],
      });
      expect(text(container)).toBe('42.0');
    });
    it('reads locale: LOCALE_ID as the framework default', async () => {
      const { container } = await render(`<cck-progress aria-label="x" [value]="42" [format]="f" />`, {
        imports,
        componentProperties: { f: decimal },
        providers: [{ provide: LOCALE_ID, useValue: 'de-DE' }],
      });
      expect(text(container)).toBe('42,0');
    });
  });

  it('exports the component for a template reference and is not focusable', async () => {
    const { container, fixture } = await render(`<cck-progress #p="cckProgress" aria-label="x" [value]="1" />`, {
      imports,
    });
    expect(fixture.debugElement.children[0]?.injector.get(CckProgress)).toBeInstanceOf(CckProgress);
    expect(part(container, '.cck-progress').hasAttribute('tabindex')).toBe(false);
  });

  it('fails with a clear message for a label outside a progress', async () => {
    @Component({ selector: 'app-x', imports, template: '<cck-progress-label>x</cck-progress-label>' })
    class Outside {
      readonly x = 1;
    }
    await expect(render(Outside)).rejects.toThrow('must be placed inside a <cck-progress>');
  });
});
