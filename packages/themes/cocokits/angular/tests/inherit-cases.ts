import { Component, signal, type Type } from '@angular/core';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckAvatarImports } from '@cocokits/angular/avatar';
import { CckAvatarGroupImports } from '@cocokits/angular/avatar-group';
import { CckAvatarLabelImports } from '@cocokits/angular/avatar-label';
import { CckButton } from '@cocokits/angular/button';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckFormField } from '@cocokits/angular/form-field';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckInput } from '@cocokits/angular/input';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { CckTextarea } from '@cocokits/angular/textarea';
import {
  CckAutocompleteContentTheme,
  CckAutocompleteTheme,
  CckAvatarGroupTheme,
  CckAvatarLabelTheme,
  CckAvatarTheme,
  CckButtonTheme,
  CckChipListTheme,
  CckDateFieldTheme,
  CckDatePickerTheme,
  CckChipTheme,
  CckFormFieldTheme,
  CckInputTheme,
  CckNumberFieldTheme,
  CckRadioGroupTheme,
  CckToggleGroupTheme,
  CckToggleTheme,
  CckRadioTheme,
  CckSelectTheme,
  CckTextareaTheme,
  CckTimeFieldTheme,
  CckTimePickerTheme,
} from '../src/index';

export const imports = [
  ...CckAutocompleteImports,
  CckAutocompleteTheme,
  CckAutocompleteContentTheme,
  ...CckAvatarImports,
  ...CckAvatarGroupImports,
  ...CckAvatarLabelImports,
  ...CckChipImports,
  ...CckChipListImports,
  ...CckDateFieldImports,
  ...CckDatePickerImports,
  ...CckTimeFieldImports,
  ...CckTimePickerImports,
  ...CckNumberFieldImports,
  ...CckRadioImports,
  ...CckRadioGroupImports,
  ...CckToggleImports,
  ...CckToggleGroupImports,
  ...CckSelectImports,
  CckButton,
  CckButtonTheme,
  CckFormField,
  CckFormFieldTheme,
  CckInput,
  CckInputTheme,
  CckTextarea,
  CckTextareaTheme,
  CckAvatarTheme,
  CckAvatarGroupTheme,
  CckAvatarLabelTheme,
  CckChipListTheme,
  CckDateFieldTheme,
  CckDatePickerTheme,
  CckTimeFieldTheme,
  CckTimePickerTheme,
  CckNumberFieldTheme,
  CckChipTheme,
  CckRadioTheme,
  CckRadioGroupTheme,
  CckToggleTheme,
  CckToggleGroupTheme,
  CckSelectTheme,
];

export type Value = string | null | undefined;
export interface Row {
  readonly child: string;
  readonly option: string;
  readonly parent: string;
  /** The markup: `parent()` and `own()` are the signals of the parent's and the child's option; `[wrap]` is a wrapper. */
  readonly template: (wrap: (inner: string) => string) => string;
}

const fieldOf = (child: string, wrap: (inner: string) => string): string =>
  `<cck-form-field [size]="parent()">${wrap(child)}</cck-form-field>`;
const radioOf = (option: string) => (wrap: (inner: string) => string) =>
  `<cck-radio-group aria-label="Plan" [${option}]="parent()">${wrap(
    `<cck-radio data-testid="child" submitValue="a" [${option}]="own()">A</cck-radio>`,
  )}</cck-radio-group>`;
const toggleOf = (option: string) => (wrap: (inner: string) => string) =>
  `<cck-toggle-group aria-label="Style" [${option}]="parent()">${wrap(
    `<button cckToggle data-testid="child" value="a" [${option}]="own()">A</button>`,
  )}</cck-toggle-group>`;
const avatar =
  '<cck-avatar data-testid="child" [size]="own()"><cck-avatar-fallback>AL</cck-avatar-fallback></cck-avatar>';

/** One row per `optionParents` pair; the table below checks that no pair is missing. */
export const rows: Row[] = [
  {
    child: 'select',
    option: 'size',
    parent: 'form-field',
    template: (wrap) =>
      fieldOf(
        '<cck-select data-testid="child" aria-label="Dish" [size]="own()"><cck-select-option value="a">A</cck-select-option></cck-select>',
        wrap,
      ),
  },
  {
    child: 'autocomplete',
    option: 'size',
    parent: 'form-field',
    template: (wrap) =>
      fieldOf(
        '<input [cckAutocomplete]="auto" data-testid="child" aria-label="Fruit" [size]="own()" /><cck-autocomplete #auto="cckAutocomplete"><cck-autocomplete-option value="a">A</cck-autocomplete-option></cck-autocomplete>',
        wrap,
      ),
  },
  {
    child: 'input',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<input cckInput data-testid="child" aria-label="Name" [size]="own()" />', wrap),
  },
  {
    child: 'textarea',
    option: 'size',
    parent: 'form-field',
    template: (wrap) =>
      fieldOf('<textarea cckTextarea data-testid="child" aria-label="Notes" [size]="own()"></textarea>', wrap),
  },
  {
    child: 'chip-list',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<cck-chip-list data-testid="child" aria-label="Tags" [size]="own()" />', wrap),
  },
  {
    child: 'date-field',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<cck-date-field data-testid="child" aria-label="Day" [size]="own()" />', wrap),
  },
  {
    child: 'date-picker',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<cck-date-picker data-testid="child" aria-label="Day" [size]="own()" />', wrap),
  },
  {
    child: 'time-field',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<cck-time-field data-testid="child" aria-label="Start" [size]="own()" />', wrap),
  },
  {
    child: 'time-picker',
    option: 'size',
    parent: 'form-field',
    template: (wrap) => fieldOf('<cck-time-picker data-testid="child" aria-label="Start" [size]="own()" />', wrap),
  },
  {
    child: 'number-field',
    option: 'size',
    parent: 'form-field',
    template: (wrap) =>
      fieldOf(
        '<cck-number-field data-testid="child" [size]="own()"><input cckNumberFieldInput aria-label="Quantity" /></cck-number-field>',
        wrap,
      ),
  },
  {
    child: 'avatar',
    option: 'size',
    parent: 'avatar-label',
    template: (wrap) => `<cck-avatar-label name="Ada" [size]="parent()">${wrap(avatar)}</cck-avatar-label>`,
  },
  {
    child: 'avatar',
    option: 'size',
    parent: 'avatar-group',
    template: (wrap) => `<cck-avatar-group [size]="parent()">${wrap(avatar)}</cck-avatar-group>`,
  },
  { child: 'radio', option: 'size', parent: 'radio-group', template: radioOf('size') },
  { child: 'radio', option: 'color', parent: 'radio-group', template: radioOf('color') },
  { child: 'radio', option: 'labelPosition', parent: 'radio-group', template: radioOf('labelPosition') },
  { child: 'toggle', option: 'size', parent: 'toggle-group', template: toggleOf('size') },
  { child: 'toggle', option: 'color', parent: 'toggle-group', template: toggleOf('color') },
  {
    child: 'chip',
    option: 'size',
    parent: 'chip-list',
    template: (wrap) =>
      `<cck-chip-list aria-label="Tags" [value]="['Pizza']" [size]="parent()">${wrap(
        '<cck-chip data-testid="child" [size]="own()">Pizza</cck-chip>',
      )}</cck-chip-list>`,
  },
];

export const attrOf: Record<string, string> = {
  size: 'data-size',
  color: 'data-cck-color',
  labelPosition: 'data-label-position',
};
/** Values that tell the parent's, the child's and the override apart (the default is `md`, `brand`, `after`). */
export const values: Record<string, { parent: string; own: string; override: string; fallback: string }> = {
  size: { parent: 'sm', own: 'lg', override: 'lg', fallback: 'md' },
  color: { parent: 'success', own: 'info', override: 'danger', fallback: 'brand' },
  labelPosition: { parent: 'before', own: 'after', override: 'before', fallback: 'after' },
};
/** The Toggle is neutral until it sets a color, so its color default differs from the others. */
export const valuesOf = (row: Row): (typeof values)[string] => ({
  ...values[row.option],
  ...(row.child === 'toggle' && row.option === 'color' ? { fallback: 'neutral' } : {}),
});

/** An `app-root` component that renders the row with the given option values of the parent and the child. */
export function rootOf(row: Row, parent: Value, own: Value): Type<unknown> {
  class Root {
    protected readonly parent = signal<Value>(parent);
    protected readonly own = signal<Value>(own);
  }
  Component({ selector: 'app-root', imports, template: row.template((inner) => inner) })(Root);
  return Root;
}

/** The value of the option's attribute on the child (`data-testid="child"`) in the markup; `null` when it is absent. */
export function attrIn(html: string, row: Row): string | null {
  const tag = /<[^>]*\sdata-testid="child"[^>]*>/.exec(html)?.[0];
  if (!tag) throw new Error('no child in the markup');
  return new RegExp(String.raw`\s${attrOf[row.option]}="([^"]*)"`).exec(tag)?.[1] ?? null;
}

/** Every `data-*` attribute in the markup, in order: the theme output, apart from what the base adds when it mounts. */
export const dataAttrsIn = (html: string): string[] => html.match(/\sdata-[\w-]+="[^"]*"/g) ?? [];
