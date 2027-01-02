import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckChipList } from '@cocokits/angular/chip-list';
import { CckDateField } from '@cocokits/angular/date-field';
import { CckFileUpload } from '@cocokits/angular/file-upload';
import { CckInput } from '@cocokits/angular/input';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { fileList, installFileInputStub, must } from '../file-upload/tests/file-input-stub';
import { dateTimeControls, dateTimeImports, segments, segmentTexts } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

/** A control that can show something that is not in its value. */
interface Row {
  readonly name: string;
  /** The element with these attributes on the control. */
  readonly template: (attrs: string) => string;
  readonly empty: unknown;
  /** A complete value, and the start value of the app. */
  readonly first: () => unknown;
  readonly second: () => unknown;
  /** The keys that leave something that is not in the value. */
  readonly half: string;
  /** What the user can type into, in order. */
  readonly stops: () => HTMLElement[];
  readonly texts: () => string[];
}

const textbox = (role = 'textbox'): HTMLInputElement => screen.getByRole<HTMLInputElement>(role);
const chipTexts = (): string[] =>
  [...document.querySelectorAll('.cck-chip__content-wrapper')].map((chip) => chip.textContent.trim());

const rows: readonly Row[] = [
  ...dateTimeControls.map(({ tag, make, later }) => ({
    name: tag,
    template: (attrs: string) => `<${tag} aria-label="When" locale="en-US" ${attrs} />`,
    empty: null,
    first: make,
    second: later,
    half: '1',
    stops: segments,
    texts: segmentTexts,
  })),
  {
    name: 'cck-chip-list',
    template: (attrs) => `<cck-chip-list aria-label="When" ${attrs} />`,
    empty: [],
    first: () => ['Cake'],
    second: () => ['Pizza'],
    half: 'Sal',
    stops: () => [textbox()],
    texts: () => [...chipTexts(), textbox().value],
  },
  {
    name: 'cckAutocomplete',
    template: (attrs) => `<input [cckAutocomplete]="auto" aria-label="When" name="dish" ${attrs} />
      <cck-autocomplete #auto="cckAutocomplete" requireSelection>
        <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
        <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
      </cck-autocomplete>`,
    empty: null,
    first: () => 'Cake',
    second: () => 'Pizza',
    half: 'xyz',
    stops: () => [textbox('combobox')],
    texts: () => [textbox('combobox').value],
  },
];
const imports = [
  ...dateTimeImports,
  ...CckAutocompleteImports,
  ...CckNumberFieldImports,
  CckChipList,
  CckFileUpload,
  CckInput,
];

interface Host {
  readonly onChange: ReturnType<typeof vi.fn>;
  readonly value: ReturnType<typeof signal<unknown>>;
  readonly touched: ReturnType<typeof signal<boolean>>;
  readonly open: ReturnType<typeof signal<boolean>>;
  readonly settle: () => Promise<void>;
}

/** Waits until the control has heard a reset and has rendered. */
const heard = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
};

/** Renders a control in a form; the app holds its value and its `touched`. */
async function mount(
  template: Row['template'],
  start: { readonly value: unknown; readonly touched: boolean },
  attrs = '[touched]="touched()"',
): Promise<Host> {
  const state = { value: signal(start.value), touched: signal(start.touched), open: signal(false) };
  const onChange = vi.fn();
  const { fixture } = await render(
    `<form (reset)="touched.set(false)">
      ${template(`[(value)]="value" (valueChangeDetails)="onChange($event)" ${attrs}`)}
      <button type="button">Outside</button>
    </form>`,
    { imports, componentProperties: { ...state, onChange } },
  );
  await fixture.whenStable();
  return { ...state, onChange, settle: () => heard(fixture) };
}

/** Types keys at a stop. */
const type = async (stop: HTMLElement, keys: string): Promise<void> => {
  stop.focus();
  await userEvent.keyboard(keys);
};
const leave = (): Promise<void> => userEvent.click(screen.getByText('Outside'));

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const rowOf = (name: string): Row => {
  const row = rows.find((entry) => entry.name === name);
  if (!row) throw new Error(`Expected a row for ${name}.`);
  return row;
};

describe.each(rows)('$name when the app resets its form from code', (row) => {
  it('drops what the user typed and the value does not have, and reports nothing', async () => {
    const host = await mount(row.template, { value: row.empty, touched: false });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    host.touched.set(true);
    await host.settle();
    expect(row.texts()).not.toEqual(before);
    host.value.set(row.empty);
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(before);
    expect(host.onChange).not.toHaveBeenCalled();
  });

  it('keeps it while the focus is in the control', async () => {
    const host = await mount(row.template, { value: row.empty, touched: true });
    await type(row.stops()[0], row.half);
    const typed = row.texts();
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(typed);
  });

  it('shows the start value after a full value, and reports nothing', async () => {
    const host = await mount(row.template, { value: row.first(), touched: true });
    const start = row.texts();
    host.value.set(row.second());
    await host.settle();
    expect(row.texts()).not.toEqual(start);
    host.value.set(row.first());
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(start);
    expect(host.onChange).not.toHaveBeenCalled();
  });

  it('keeps a complete value', async () => {
    const host = await mount(row.template, { value: row.first(), touched: true });
    const before = row.texts();
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(before);
    expect(host.onChange).not.toHaveBeenCalled();
  });

  it.each(['disabled', 'readonly'])('drops what the user typed while the app keeps it %s', async (lock) => {
    const attrs = `[touched]="touched()" [${lock}]="open()"`;
    const host = await mount(row.template, { value: row.empty, touched: true }, attrs);
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    host.open.set(true);
    await host.settle();
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(before);
  });

  it('keeps what the user typed when the app passes no touched', async () => {
    const host = await mount(row.template, { value: row.empty, touched: false }, '');
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    host.value.set(row.empty);
    await host.settle();
    expect(row.texts()).toEqual(typed);
  });

  it('reports a native reset once when the app also resets touched', async () => {
    const start = row.first();
    const host = await mount(row.template, { value: start, touched: true });
    const before = row.texts();
    host.value.set(row.second());
    await host.settle();
    await type(row.stops().at(-1) ?? textbox(), row.half === '1' ? '{Backspace}' : row.half);
    await leave();
    host.onChange.mockClear();
    document.forms[0].reset();
    await host.settle();
    expect(row.texts()).toEqual(before);
    expect(host.value()).toEqual(start);
    // The Autocomplete has no `valueChangeDetails`.
    const reasons = row.name === 'cckAutocomplete' ? [] : ['form-reset'];
    expect(host.onChange.mock.calls.map(([details]) => (details as { reason: string }).reason)).toEqual(reasons);
  });

  it('drops what the user typed when a reactive form is reset', async () => {
    const group = new FormGroup({ when: new FormControl<unknown>(row.empty, { nonNullable: true }) });
    const { fixture } = await render(
      `<form [formGroup]="group">${row.template('formControlName="when"')}<button type="button">Outside</button></form>`,
      { imports: [...imports, ReactiveFormsModule], componentProperties: { group } },
    );
    await fixture.whenStable();
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    expect(row.texts()).not.toEqual(before);
    group.reset();
    await heard(fixture);
    expect(row.texts()).toEqual(before);
  });

  it('drops what the user typed when a disabled reactive form is marked as untouched', async () => {
    const group = new FormGroup({ when: new FormControl<unknown>(row.empty, { nonNullable: true }) });
    const { fixture } = await render(
      `<form [formGroup]="group">${row.template('formControlName="when"')}<button type="button">Outside</button></form>`,
      { imports: [...imports, ReactiveFormsModule], componentProperties: { group } },
    );
    await fixture.whenStable();
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    group.disable();
    await heard(fixture);
    expect(row.texts()).not.toEqual(before);
    group.markAsUntouched();
    await heard(fixture);
    expect(row.texts()).toEqual(before);
  });
});

describe('cck-date-range-picker when the app resets its form from code', () => {
  const row = rowOf('cck-date-range-picker');

  it('drops a complete side while the value is empty', async () => {
    const host = await mount(row.template, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], '12052026');
    await leave();
    expect(row.texts().slice(0, 3)).toEqual(['12', '5', '2026']);
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(before);
    expect(host.onChange).not.toHaveBeenCalled();
  });

  it('keeps the start while the focus is in the end', async () => {
    const host = await mount(row.template, { value: null, touched: true });
    await type(row.stops()[0], '1');
    row.stops()[3].focus();
    const typed = row.texts();
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(typed);
  });
});

describe('cck-date-picker when the app resets its form from code', () => {
  it('keeps what the user typed while the popup is open', async () => {
    const row = rowOf('cck-date-picker');
    const attrs = '[touched]="touched()" [(opened)]="open"';
    const host = await mount(row.template, { value: null, touched: true }, attrs);
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    host.open.set(true);
    await host.settle();
    host.touched.set(false);
    await host.settle();
    host.open.set(false);
    await host.settle();
    expect(row.texts()).toEqual(typed);
  });

  it('drops what the user typed when the window has lost the focus', async () => {
    const row = rowOf('cck-date-picker');
    const host = await mount(row.template, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    host.touched.set(false);
    await host.settle();
    expect(row.texts()).toEqual(before);
  });
});

describe('cckAutocomplete when the app resets its form from code', () => {
  it('leaves the error of a blocked submit', async () => {
    const row = rowOf('cckAutocomplete');
    const host = await mount(row.template, { value: null, touched: true }, '[touched]="touched()" required');
    // The forms module of the imports turns the check of the browser off.
    document.forms[0].noValidate = false;
    await type(textbox('combobox'), 'xyz');
    await leave();
    document.forms[0].requestSubmit();
    await host.settle();
    expect(textbox('combobox').getAttribute('aria-invalid')).toBe('true');
    await leave();
    host.touched.set(false);
    await host.settle();
    expect(textbox('combobox').value).toBe('');
    expect(textbox('combobox').getAttribute('aria-invalid')).toBe('true');
  });
});

@Component({
  imports: [CckChipList, CckDateField, FormField],
  template: `<form>
    <cck-date-field aria-label="Day" locale="en-US" [formField]="order.day" />
    <cck-chip-list aria-label="Tags" [formField]="order.tags" />
    <button type="button">Outside</button>
  </form>`,
})
class SignalHost {
  readonly saving = signal(false);
  readonly model = signal<{ day: Date | null; tags: readonly string[] }>({ day: null, tags: [] });
  readonly order = form(this.model, (path) => {
    disabled(path, { when: () => this.saving() });
  });
}

describe('a Signal Forms field', () => {
  const setup = async () => {
    const { fixture } = await render(SignalHost);
    await fixture.whenStable();
    await type(segments()[0], '1');
    await type(textbox(), 'Sal');
    await leave();
    return fixture;
  };

  it('drops what the user typed on reset()', async () => {
    const fixture = await setup();
    fixture.componentInstance.order().reset();
    await heard(fixture);
    expect([...segmentTexts(), textbox().value]).toEqual(['mm', 'dd', 'yyyy', '']);
  });

  it('keeps what the user typed when the app disables it, which also takes touched back', async () => {
    const fixture = await setup();
    fixture.componentInstance.saving.set(true);
    await heard(fixture);
    fixture.componentInstance.saving.set(false);
    await heard(fixture);
    expect([...segmentTexts(), textbox().value]).toEqual(['1', 'dd', 'yyyy', 'Sal']);
  });
});

describe('a control that shows only its value', () => {
  it('cck-number-field: has no typed text left after the focus leaves it', async () => {
    const host = await mount(
      (attrs) => `<cck-number-field ${attrs}><input cckNumberFieldInput aria-label="Amount" /></cck-number-field>`,
      { value: null, touched: true },
    );
    const input = textbox('spinbutton');
    await type(input, '-');
    expect(input.value).toBe('-');
    await leave();
    expect(input.value).toBe('');
    host.touched.set(false);
    await host.settle();
    expect(input.value).toBe('');
    expect(host.onChange).not.toHaveBeenCalled();
  });

  it('cckInput: has every typed text in its value', async () => {
    const host = await mount((attrs) => `<input cckInput aria-label="Name" ${attrs} />`, { value: '', touched: true });
    await type(textbox(), 'half');
    await leave();
    expect(host.value()).toBe('half');
    host.value.set('');
    host.touched.set(false);
    await host.settle();
    expect(textbox().value).toBe('');
  });

  it('cck-file-upload: has every chosen file in its value', async () => {
    const stub = installFileInputStub();
    const host = await mount((attrs) => `<cck-file-upload aria-label="Files" ${attrs} />`, {
      value: [],
      touched: true,
    });
    const input = must(document.querySelector<HTMLInputElement>('input[type="file"]'));
    const file = new File(['a'], 'a.txt');
    input.files = fileList([file]);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(host.value()).toEqual([file]);
    host.value.set([]);
    host.touched.set(false);
    await host.settle();
    expect(input.files).toHaveLength(0);
    stub.restore();
  });
});
