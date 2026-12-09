import { describe, expect, it } from 'vitest';
import { COMPILE_TIMEOUT, compileStrictTemplate } from '../../tests/strict-template';

/**
 * A template compiled with `strictTemplates` types the panel of `[cckAutocomplete]` by one option, so a `multiple`
 * panel works with a list `value` and a panel of another option type is rejected (D14). A value of fixed texts, such as
 * `'Apple' | 'Banana'`, also takes a panel of plain text (D15).
 */
const HEAD = `import { Component, input, signal } from '@angular/core';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';

interface Dish {
  readonly name: string;
}
type Fruit = 'Apple' | 'Banana';
`;

const CLASS = `
export class Host {
  readonly fruits = signal<readonly string[]>([]);
  readonly list = signal<string[]>([]);
  readonly dishName = signal<string | null>(null);
  readonly dish = signal<Dish | null>(null);
  readonly dishes = signal<readonly Dish[]>([]);
  readonly name = (d: Dish) => d.name;
  readonly num = (n: number) => String(n);
  readonly defaultValue = input<'' | 'Apple' | 'Banana'>('');
  readonly pick = signal<Fruit | null>(null);
  readonly picks = signal<readonly Fruit[]>([]);
  readonly fruitLabel = (f: Fruit) => f;
  readonly report = (value: unknown) => value;
}
`;

function compile(name: string, template: string): { ok: boolean; output: string } {
  return compileStrictTemplate(
    name,
    `${HEAD}
@Component({
  selector: 'spike-host',
  imports: [CckAutocompleteImports],
  template: \`${template}\`,
})${CLASS}`,
  );
}

const input = (ref: string, bindings: string): string =>
  `<input [cckAutocomplete]="${ref}" aria-label="x" ${bindings} />`;
const panel = (ref: string, attributes = ''): string =>
  `<cck-autocomplete #${ref}="cckAutocomplete" ${attributes}></cck-autocomplete>`;

describe('strict template checking of the Autocomplete trigger', { timeout: COMPILE_TIMEOUT }, () => {
  it.each([
    [
      'A multiple list, one way and valueChange',
      input('a', '[value]="fruits()" (valueChange)="fruits.set($event ?? [])"') + panel('a', 'multiple'),
    ],
    ['B multiple list, two way', input('b', '[(value)]="list"') + panel('b', 'multiple')],
    ['C single string, two way', input('c', '[(value)]="dishName"') + panel('c')],
    ['D single object with displayWith', input('d', '[(value)]="dish"') + panel('d', '[displayWith]="name"')],
    ['E object panel without a value binding', input('e', '') + panel('e', '[displayWith]="name"')],
    ['F multiple objects', input('f', '[(value)]="dishes"') + panel('f', 'multiple [displayWith]="name"')],
    [
      'G itemToStringValue only on the input',
      input('g', '[itemToStringValue]="name"') + panel('g', '[displayWith]="name"'),
    ],
    [
      'H clear button of a multiple panel',
      input('h', '') + panel('h', 'multiple') + '<button [cckAutocompleteClearFor]="h"></button>',
    ],
    [
      'U1 fixed texts, one way, with a plain panel',
      input('u1', '[value]="defaultValue()" (valueChange)="report($event)"') + panel('u1'),
    ],
    ['U2 fixed texts, two way, with a plain panel', input('u2', '[(value)]="pick"') + panel('u2')],
    [
      'U3 a list of fixed texts with a multiple panel',
      input('u3', '[value]="picks()" (valueChange)="picks.set($event ?? [])"') + panel('u3', 'multiple'),
    ],
    ['U4 fixed texts with displayWith', input('u4', '[(value)]="pick"') + panel('u4', '[displayWith]="fruitLabel"')],
  ])('compiles %s', (title, template) => {
    const result = compile(`ok-${title.split(' ')[0]}`, template);
    expect(result.output).toBe('');
    expect(result.ok).toBe(true);
  });

  it.each([
    ['X a Dish value with a panel of numbers', input('x', '[(value)]="dish"') + panel('x', '[displayWith]="num"')],
    [
      'Y a list of Dish with a panel of numbers',
      input('y', '[(value)]="dishes"') + panel('y', 'multiple [displayWith]="num"'),
    ],
    ['Z1 fixed texts with a panel of numbers', input('z1', '[(value)]="pick"') + panel('z1', '[displayWith]="num"')],
    ['Z2 a Dish value with a plain panel', input('z2', '[(value)]="dish"') + panel('z2')],
    ['Z3 a text value with a panel of Dish', input('z3', '[(value)]="dishName"') + panel('z3', '[displayWith]="name"')],
  ])('rejects %s', (title, template) => {
    const result = compile(`bad-${title.split(' ')[0]}`, template);
    expect(result.ok).toBe(false);
    expect(result.output).toMatch(/TS2322/);
  });
});
