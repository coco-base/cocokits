import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { gone, input, must, visibleOptions } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

interface City {
  readonly id: number;
  readonly name: string;
}
const oslo: City = { id: 1, name: 'Oslo' };

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <form (submit)="submit($event)">
      <input
        [cckAutocomplete]="auto"
        aria-label="Fruit"
        name="fruit"
        [value]="value()"
        (valueChange)="value.set($event); log.push($event)"
      />
      <cck-autocomplete
        #auto="cckAutocomplete"
        [requireSelection]="requireSelection()"
        [multiple]="multiple()"
        (opened)="log.push(true)"
        (closed)="log.push(false)"
      >
        <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
        <cck-autocomplete-option value="Banana" disabled>Banana</cck-autocomplete-option>
        <cck-autocomplete-option value="Cherry">Cherry</cck-autocomplete-option>
        <cck-autocomplete-option value="Apricot">Apricot</cck-autocomplete-option>
      </cck-autocomplete>
      <p id="outside">Outside</p>
      <button>Send</button>
    </form>
  `,
})
class Fruits {
  readonly value = signal<string | readonly string[] | null | undefined>(null);
  readonly requireSelection = signal<boolean | undefined>(undefined);
  readonly multiple = signal(false);
  readonly log: unknown[] = [];
  readonly sent: unknown[] = [];

  submit(event: Event): void {
    event.preventDefault();
    this.sent.push(...data('fruit'));
  }
}

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <form>
      <input [cckAutocomplete]="auto" aria-label="City" name="city" [(value)]="value" [itemToStringValue]="idOf" />
      <cck-autocomplete #auto="cckAutocomplete" [displayWith]="nameOf" [compareWith]="same">
        <cck-autocomplete-option [value]="oslo">Oslo</cck-autocomplete-option>
      </cck-autocomplete>
      <p id="outside">Outside</p>
    </form>
  `,
})
class Cities {
  readonly value = signal<City | null>(null);
  readonly oslo = oslo;
  readonly nameOf = (city: City): string => city.name.trim();
  readonly idOf = (city: City): string => city.id.toFixed();
  readonly same = (a: City, b: City): boolean => a.id.toFixed() === b.id.toFixed();
}

const outside = (): HTMLElement => must(document.getElementById('outside'));
const data = (name: string): FormDataEntryValue[] => new FormData(must(document.querySelector('form'))).getAll(name);

/** An exit animation of every element that runs until the returned function is called. */
function holdExit(): () => void {
  let end = (): void => undefined;
  const finished = new Promise<void>((resolve) => {
    end = resolve;
  });
  const animation = {
    finished,
    animationName: 'exit',
    playState: 'running',
    effect: { getComputedTiming: () => ({ endTime: 300 }) },
  };
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', { value: () => [animation], configurable: true });
  return end;
}

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
});

describe('Autocomplete: the typed text is a value', () => {
  it('keeps the typed text after a press outside and emits the value first, then one close', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Fruits);
    await user.type(input(), 'ch');
    await user.click(outside());
    await gone();
    expect(input().value).toBe('ch');
    expect(fixture.componentInstance.log).toEqual([true, 'c', 'ch', false]);
  });

  it.each(['Tab', 'Enter'])('takes the option with the typed text on %s', async (key) => {
    const user = userEvent.setup();
    const { fixture } = await render(Fruits);
    await user.type(input(), 'cherry');
    await user.keyboard(`{${key}}`);
    await gone();
    expect(input().value).toBe('Cherry');
    expect(fixture.componentInstance.log.slice(-2)).toEqual(['Cherry', false]);
  });

  it.each(['Enter', 'click'])('adds the keys typed right after a choice with %s to the label', async (choice) => {
    const user = userEvent.setup();
    const { fixture } = await render(Fruits);
    await user.type(input(), 'ch{ArrowDown}');
    await fixture.whenStable();
    // No render between the choice and the next key: a fast typist, or a paste, comes before it.
    if (choice === 'click') must(document.querySelector<HTMLElement>('[role=option]:not([hidden])')).click();
    else input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    input().value += '!';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(input().value).toBe('Cherry!');
  });

  it('adds the text to a multiple value, with Enter without a submit and when the user leaves', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Fruits);
    const host = fixture.componentInstance;
    host.multiple.set(true);
    host.value.set([]);
    await fixture.whenStable();
    await user.type(input(), 'Kiwi{Enter}');
    await fixture.whenStable();
    expect(input().value).toBe('');
    await user.type(input(), 'apple');
    await user.click(outside());
    await gone();
    expect(host.log.filter(Array.isArray)).toEqual([['Kiwi'], ['Kiwi', 'Apple']]);
    expect(host.sent).toEqual([]);
    expect(data('fruit')).toEqual(['Kiwi', 'Apple']);
  });

  it('submits the option with Enter, and a reset brings the first value back', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Fruits);
    await user.type(input(), 'cherry{Enter}');
    expect(fixture.componentInstance.sent).toEqual(['Cherry']);
    await user.clear(input());
    await user.type(input(), 'Kiwi');
    await user.click(outside());
    await gone();
    expect(data('fruit')).toEqual(['Kiwi']);
    must(document.querySelector('form')).reset();
    await vi.waitFor(() => {
      expect(input().value).toBe('');
      expect(data('fruit')).toEqual(['']);
    });
  });

  it('holds a typed text next to objects, and the functions get objects only', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Cities);
    const state = (): unknown[] => [fixture.componentInstance.value(), input().value, data('city')];
    await user.type(input(), 'osl');
    await user.click(outside());
    await gone();
    expect(state()).toEqual(['osl', 'osl', ['osl']]);
    await user.type(input(), 'o');
    await user.click(outside());
    await gone();
    expect(state()).toEqual([oslo, 'Oslo', ['1']]);
  });
});

describe('Autocomplete: the list goes away', () => {
  it.each([
    ['a press outside', false],
    ['requireSelection', true],
  ])('keeps its options until it is gone, %s', async (_name, requireSelection) => {
    const user = userEvent.setup();
    const end = holdExit();
    const { fixture } = await render(Fruits);
    fixture.componentInstance.requireSelection.set(requireSelection);
    await user.type(input(), 'ap');
    await fixture.whenStable();
    expect(visibleOptions()).toEqual(['Apple', 'Apricot']);
    await user.click(outside());
    await fixture.whenStable();
    expect(screen.getByRole('listbox').getAttribute('data-state')).toBe('closed');
    expect(visibleOptions()).toEqual(['Apple', 'Apricot']);
    end();
    await gone();
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    await user.click(input());
    await fixture.whenStable();
    expect(visibleOptions()).toHaveLength(4);
  });
});
