import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { provideCckConfig } from '@cocokits/angular-core';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { provideCckTimeFieldConfig } from '@cocokits/angular/time-field';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports, provideCckTimePickerConfig } from '../index';
import { must, optionTexts, root, segment, stubOverlay, trigger } from './fixtures';

const imports = [...CckTimePickerImports, ...CckFormFieldImports, ...CckLabelImports];

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Time picker config by level', () => {
  const app = provideCckConfig({ locale: 'en-US', timePicker: { interval: '1h', labels: { trigger: 'App' } } });
  const open = async (template: string, providers: unknown[] = []) => {
    const rendered = await render(template, { imports, providers: [app, ...providers] as never });
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    return rendered;
  };

  it('reads interval and the trigger label from the app, then a provider, then the instance', async () => {
    await open(`<cck-time-picker aria-label="x" min="09:00" max="11:00" />`);
    expect(optionTexts()).toEqual(['9:00 AM', '10:00 AM', '11:00 AM']);
    expect(trigger().getAttribute('aria-label')).toBe('App, x');
  });

  it('lets a provider win over the app and the instance win over the provider', async () => {
    await open(
      `<cck-time-picker aria-label="x" min="09:00" max="10:00" interval="30" [labels]="{ trigger: 'Own' }" />`,
      [provideCckTimePickerConfig({ interval: '15m', labels: { trigger: 'Provided' } })],
    );
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM']);
    expect(trigger().getAttribute('aria-label')).toBe('Own, x');
  });

  it('falls through a bad instance interval to the config', async () => {
    await open(`<cck-time-picker aria-label="x" min="09:00" max="11:00" interval="abc" />`, [
      provideCckTimePickerConfig({ interval: '45m' }),
    ]);
    expect(optionTexts()).toEqual(['9:00 AM', '9:45 AM', '10:30 AM']);
  });

  it('takes hour cycle, granularity and segment texts from the Time field config', async () => {
    await render(`<cck-time-picker aria-label="x" min="09:00" max="09:30" interval="30m" />`, {
      imports,
      providers: [
        app,
        provideCckTimeFieldConfig({ hourCycle: 24, granularity: 'second', labels: { hourPlaceholder: 'HH' } }),
      ],
    });
    expect(screen.getAllByRole('spinbutton').map((s) => s.dataset.type)).toEqual(['hour', 'minute', 'second']);
    expect(must(root().querySelector('.cck-time-picker__segment')).textContent).toBe('HH');
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['09:00:00', '09:30:00']);
  });

  it('writes persian digits for fa-IR in the segments and the list', async () => {
    await render(`<cck-time-picker aria-label="x" locale="fa-IR" min="09:00" max="09:30" [value]="v" />`, {
      imports,
      providers: [app],
      componentProperties: { v: new Date(2026, 11, 5, 9, 30) },
    });
    expect(segment('minute').textContent).toMatch(/[\u06F0-\u06F9]/);
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts().every((text) => /[\u06F0-\u06F9]/.test(text))).toBe(true);
  });
});

describe('Time picker selected option by granularity', () => {
  const selectedText = async (granularity: string): Promise<string | undefined> => {
    await render(
      `<cck-time-picker aria-label="x" locale="en-US" granularity="${granularity}" interval="30m" min="09:00" max="10:00" [value]="v" [opened]="true" />`,
      { imports, componentProperties: { v: new Date(2026, 11, 5, 9, 30, 45) } },
    );
    await screen.findByRole('listbox');
    return screen.queryAllByRole('option', { selected: true })[0]?.textContent.trim();
  };

  it('selects 9:30 at minute, 9:00 at hour, none at second', async () => {
    expect(await selectedText('minute')).toBe('9:30 AM');
  });
  it('selects the hour option at hour granularity', async () => {
    expect(await selectedText('hour')).toBe('9:00 AM');
  });
  it('selects none at second granularity', async () => {
    expect(await selectedText('second')).toBeUndefined();
  });
});

describe('Time picker form', () => {
  const hidden = (): HTMLInputElement | null => document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');

  it('sends HH:mm under the name after a choice, and empty without a value', async () => {
    await render(
      `<form><cck-time-picker aria-label="x" locale="en-US" name="start" min="09:00" max="10:00" /></form>`,
      { imports },
    );
    expect(hidden()?.value).toBe('');
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('option', { name: '9:30 AM' }));
    expect(hidden()?.value).toBe('09:30');
    expect(hidden()?.getAttribute('name')).toBe('start');
  });

  it('renders no hidden input without a name', async () => {
    await render(`<cck-time-picker aria-label="x" />`, { imports });
    expect(hidden()).toBeNull();
  });

  it('restores the mount value on native reset with the reason form-reset', async () => {
    const onChange = vi.fn<(reason: string) => void>();
    await render(
      `<form><cck-time-picker aria-label="x" locale="en-US" name="start" min="09:00" max="10:00" [value]="v" (valueChangeDetails)="onChange($event.reason)" /></form>`,
      { imports, componentProperties: { v: new Date(2026, 11, 5, 9, 0), onChange } },
    );
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('option', { name: '10:00 AM' }));
    expect(hidden()?.value).toBe('10:00');
    must(document.querySelector('form')).reset();
    await vi.waitFor(() => {
      expect(hidden()?.value).toBe('09:00');
    });
    expect(onChange.mock.calls.map((c) => c[0])).toEqual(['option', 'form-reset']);
  });

  it('restores the mount value on native reset without a name', async () => {
    const onChange = vi.fn<(reason: string) => void>();
    await render(
      `<form><cck-time-picker aria-label="x" locale="en-US" min="09:00" max="10:00" [value]="v" (valueChangeDetails)="onChange($event.reason)" /></form>`,
      { imports, componentProperties: { v: new Date(2026, 11, 5, 9, 0), onChange } },
    );
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('option', { name: '10:00 AM' }));
    must(document.querySelector('form')).reset();
    await vi.waitFor(() => {
      expect(onChange.mock.calls.map((c) => c[0])).toEqual(['option', 'form-reset']);
    });
  });

  it('is touched when focus leaves the picker, not when the list closes', async () => {
    await render(`<cck-time-picker aria-label="x" min="09:00" max="10:00" /><button id="out">out</button>`, {
      imports,
    });
    await userEvent.click(trigger());
    await userEvent.click(await screen.findByRole('option', { name: /9:00/ }));
    expect(root().hasAttribute('data-touched')).toBe(false);
    segment('hour').focus();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await userEvent.click(must(document.getElementById('out')));
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('works with a reactive form control and a Signal Forms field', async () => {
    @Component({
      imports: [...imports, ReactiveFormsModule, FormField],
      template: `<cck-time-picker aria-label="a" locale="en-US" [formControl]="control" min="09:00" max="10:00" />
        <cck-time-picker aria-label="b" locale="en-US" [formField]="model.time" min="09:00" max="10:00" />`,
    })
    class Host {
      readonly control = new FormControl<Date | null>(null);
      readonly state = signal<{ time: Date | null }>({ time: null });
      readonly model = form(this.state);
    }
    const { fixture } = await render(Host);
    expect(screen.getAllByRole('group')).toHaveLength(2);
    const triggers = screen.getAllByRole('combobox');
    await userEvent.click(must(triggers[0]));
    await userEvent.click(await screen.findByRole('option', { name: '9:30 AM' }));
    expect(fixture.componentInstance.control.value?.getMinutes()).toBe(30);
    await userEvent.click(must(triggers[1]));
    await userEvent.click(await screen.findByRole('option', { name: '10:00 AM' }));
    expect(fixture.componentInstance.state().time?.getHours()).toBe(10);
  });
});

describe('Time picker in a form field', () => {
  it('is named by the label and anchors to the form field box', async () => {
    await render(
      `<cck-form-field><label cckLabel>Start</label><cck-time-picker locale="en-US" min="09:00" max="10:00" /></cck-form-field>`,
      { imports },
    );
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root());
    expect(trigger().getAttribute('aria-labelledby')).toContain(trigger().id);
  });
});
