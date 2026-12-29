import { ApplicationRef, Renderer2, signal } from '@angular/core';
import { EventManager } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { expect, vi } from 'vitest';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckFileUploadImports } from '@cocokits/angular/file-upload';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckInputImports } from '@cocokits/angular/input';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckSliderImports } from '@cocokits/angular/slider';
import { CckSwitchImports } from '@cocokits/angular/switch';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '@cocokits/angular/toggle-group';
import { dateTimeControls, dateTimeImports } from './date-time-controls';

/** What disables the control: its own input, the Form field, the `fieldset`, or the input of the focused item. */
export type Source = 'own' | 'field' | 'fieldset' | 'item';
/** The sources that disable the whole control. */
export const sources: readonly Source[] = ['own', 'field', 'fieldset'];

/** A control that can be disabled while it has the focus. */
export interface Row {
  readonly name: string;
  readonly template: string;
  /** The element that takes the focus. */
  readonly target: string;
  /** The classes of the elements that show `data-focused` during a visit. */
  readonly shows: readonly string[];
}

const LOCK = `[disabled]="locks.own()" (touch)="log.push('touch')"`;
const BIND = `${LOCK} [readonly]="readonly()" aria-label="Name"`;

/** Every control with one element or one box that takes the focus. */
export const controls: readonly Row[] = [
  { name: 'Input', template: `<input cckInput ${BIND} />`, target: 'input', shows: ['cck-form-field', 'cck-input'] },
  {
    name: 'Textarea',
    template: `<textarea cckTextarea ${BIND}></textarea>`,
    target: 'textarea',
    shows: ['cck-form-field', 'cck-textarea'],
  },
  {
    name: 'Checkbox',
    template: `<cck-checkbox ${BIND} />`,
    target: 'input',
    shows: ['cck-checkbox', 'cck-form-field'],
  },
  { name: 'Switch', template: `<cck-switch ${BIND} />`, target: 'input', shows: ['cck-form-field', 'cck-switch'] },
  {
    name: 'Number field',
    template: `<cck-number-field ${BIND}><input cckNumberFieldInput aria-label="Name" /></cck-number-field>`,
    target: 'input',
    shows: ['cck-form-field', 'cck-number-field'],
  },
  {
    name: 'Slider',
    template: `<cck-slider ${BIND}><input cckSliderThumb /></cck-slider>`,
    target: 'input',
    shows: ['cck-form-field', 'cck-slider'],
  },
  {
    name: 'File upload',
    template: `<cck-file-upload ${BIND}><button cckFileUploadTrigger>Choose</button></cck-file-upload>`,
    target: 'button',
    shows: ['cck-file-upload', 'cck-form-field'],
  },
  {
    name: 'Chip list',
    template: `<cck-chip-list ${BIND} [value]="['a']" />`,
    target: 'input',
    shows: ['cck-chip-list', 'cck-form-field'],
  },
  {
    name: 'Chip list with suggestions',
    template: `<cck-chip-list ${BIND} [cckAutocomplete]="panel" />
      <cck-autocomplete #panel><cck-autocomplete-option value="a">a</cck-autocomplete-option></cck-autocomplete>`,
    target: 'input',
    shows: ['cck-chip-list', 'cck-form-field'],
  },
  {
    name: 'Select',
    template: `<cck-select ${BIND} (openedChange)="log.push('open ' + $event)" (selectionChange)="log.push('change')">
        <cck-select-option value="a">a</cck-select-option></cck-select>`,
    target: 'button',
    shows: ['cck-form-field'],
  },
  {
    name: 'Autocomplete',
    template: `<input ${BIND} [cckAutocomplete]="panel" (valueChange)="log.push('change')" />
      <cck-autocomplete #panel autoSelectActiveOption (opened)="log.push('open true')" (closed)="log.push('open false')">
        <cck-autocomplete-option value="a">a</cck-autocomplete-option></cck-autocomplete>`,
    target: 'input',
    shows: ['cck-form-field'],
  },
];

/** The controls made of items, with the focus in an item that has its own `disabled`. */
export const groups: readonly Row[] = [
  {
    name: 'Radio group',
    template: `<cck-radio-group ${LOCK} aria-label="Name"><cck-radio submitValue="a" [disabled]="locks.item()">a</cck-radio>
      <cck-radio submitValue="b">b</cck-radio></cck-radio-group>`,
    target: 'input',
    shows: [],
  },
  {
    name: 'Checkbox group',
    template: `<cck-checkbox-group ${LOCK} aria-label="Name"><cck-checkbox submitValue="a" [disabled]="locks.item()">a</cck-checkbox>
      <cck-checkbox submitValue="b">b</cck-checkbox></cck-checkbox-group>`,
    target: 'input',
    shows: ['cck-checkbox'],
  },
  {
    name: 'Toggle group',
    template: `<cck-toggle-group ${LOCK} aria-label="Name"><button cckToggle value="a" [disabled]="locks.item()">a</button>
      <button cckToggle value="b">b</button></cck-toggle-group>`,
    target: 'button',
    shows: [],
  },
  {
    name: 'Chip list, the toggle of the last chip',
    template: `<cck-chip-list ${BIND} [value]="[{ value: 'a', selected: false }]">
      <cck-chip [selected]="false" [disabled]="locks.item()">a</cck-chip></cck-chip-list>`,
    target: '.cck-chip button',
    shows: ['cck-chip-list', 'cck-form-field'],
  },
  {
    name: 'Chip list, the remove button of the last chip',
    template: `<cck-chip-list ${BIND} [value]="['a']"><cck-chip removable [disabled]="locks.item()">a</cck-chip></cck-chip-list>`,
    target: '.cck-chip button',
    shows: ['cck-chip-list', 'cck-form-field'],
  },
];

/** The controls of a date or a time, with the focus in a segment. Their other cases are in the tests of the date and time controls. */
export const dateTimes: readonly Row[] = dateTimeControls.map(({ tag }) => ({
  name: tag,
  template: `<${tag} ${BIND} />`,
  target: '[role="spinbutton"]',
  // Both date pickers have the same class.
  shows: [tag.replace('range-', ''), 'cck-form-field'].sort(),
}));

/** The controls that keep no fact about the focus. */
export const plain: readonly Row[] = [
  {
    name: 'Radio',
    template: `<cck-radio name="r" [disabled]="locks.own()">a</cck-radio>`,
    target: 'input',
    shows: [],
  },
  {
    name: 'Toggle',
    template: `<button cckToggle [disabled]="locks.own()">a</button>`,
    target: 'button',
    shows: [],
  },
];

const imports = [
  ...CckAutocompleteImports,
  ...CckCheckboxImports,
  ...CckCheckboxGroupImports,
  ...CckChipImports,
  ...CckChipListImports,
  ...CckFileUploadImports,
  ...CckFormFieldImports,
  ...CckInputImports,
  ...CckNumberFieldImports,
  ...CckRadioImports,
  ...CckRadioGroupImports,
  ...CckSelectImports,
  ...CckSliderImports,
  ...CckSwitchImports,
  ...CckTextareaImports,
  ...CckToggleImports,
  ...CckToggleGroupImports,
  ...dateTimeImports,
];

/** Whether every listener renders after it ran, as in an app with zone.js. */
let rendersAfterListener = false;

/** Makes Angular render after each listener while `rendersAfterListener` is on. */
function watchListeners(): void {
  const listen = Reflect.get(EventManager.prototype, 'addEventListener');
  vi.spyOn(EventManager.prototype, 'addEventListener').mockImplementation(function (
    this: EventManager,
    element,
    name,
    handler,
    options,
  ) {
    const andRender = (event: Event): unknown => {
      const result = (handler as (event: Event) => unknown)(event);
      if (!rendersAfterListener) return result;
      // A listener that runs inside this render waits for its end, as zone.js does.
      rendersAfterListener = false;
      TestBed.inject(ApplicationRef).tick();
      rendersAfterListener = true;
      return result;
    };
    return listen.call(this, element, name, andRender, options);
  });
}

const FOCUS_EVENTS = ['focus', 'blur', 'focusin', 'focusout'];

/** Renders the control in a Form field in a `fieldset`, and puts the focus in it. Its reports go into a log. */
export async function visit(row: Row) {
  const log: string[] = [];
  const locks = { own: signal(false), field: signal(false), fieldset: signal(false), item: signal(false) };
  const readonly = signal(false);
  watchListeners();
  const { fixture } = await render(
    `<fieldset [disabled]="locks.fieldset()"><cck-form-field [disabled]="locks.field()">${row.template}</cck-form-field></fieldset>
      <button type="button">Outside</button>`,
    {
      imports,
      componentProperties: { locks, readonly, log },
    },
  );
  const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
  const target = (): HTMLElement =>
    document.querySelector<HTMLElement>(`cck-form-field ${row.target}`) ?? expect.fail('Expected a focus target.');
  /** The control hears of its `fieldset` from a mutation observer, and a browser moves the focus after a frame. */
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 20);
      });
    });
    await fixture.whenStable();
  };
  /** Takes the focus to the page with no event, as Firefox and WebKit do for a disabled element that moves in the DOM. */
  const drop = (): void => {
    const renderer = fixture.debugElement.injector.get(Renderer2);
    const stops = FOCUS_EVENTS.map((type) =>
      renderer.listen(
        'window',
        type,
        (event: Event) => {
          event.stopImmediatePropagation();
        },
        { capture: true },
      ),
    );
    outside().focus();
    outside().blur();
    for (const stop of stops) stop();
    expect(document.activeElement).toBe(document.body);
  };
  /**
   * Tells the loss of the focus as a browser does: `blur`, then `focusout`.
   *
   * @param between - `render` renders between the two events, `zone` renders after each listener.
   */
  const tell = (lost: Element, between?: 'render' | 'zone'): void => {
    rendersAfterListener = between === 'zone';
    lost.dispatchEvent(new FocusEvent('blur', { composed: true }));
    if (between === 'render') TestBed.inject(ApplicationRef).tick();
    lost.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    rendersAfterListener = false;
  };
  const leave = async (): Promise<void> => {
    outside().focus();
    await settle();
  };
  const enter = async (): Promise<void> => {
    target().focus();
    await settle();
  };
  /** The classes of the elements that show the focus, sorted. */
  const marks = (): string[] =>
    [...document.querySelectorAll('[data-focused]')].map((element) => element.classList[0]).sort();
  const fieldset = (): HTMLFieldSetElement => document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.');
  await settle();
  await enter();
  expect(document.activeElement).toBe(target());
  expect(marks()).toEqual(row.shows);
  expect(log).toEqual([]);
  return { fixture, log, locks, readonly, target, settle, drop, tell, leave, enter, marks, fieldset };
}
