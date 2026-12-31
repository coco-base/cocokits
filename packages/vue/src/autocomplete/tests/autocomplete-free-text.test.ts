// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { AutocompleteValueOf } from '../index';
import {
  autocompleteView,
  gone,
  input,
  mountView,
  must,
  option,
  record,
  settle,
  shown,
  stubOverlayBrowser,
} from './fixtures';

interface City {
  readonly id: number;
  readonly name: string;
}
const oslo: City = { id: 1, name: 'Oslo' };

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

const setup = (): ReturnType<typeof userEvent.setup> =>
  userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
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

describe('Autocomplete: the typed text is a value', () => {
  it('keeps the typed text after a press outside and emits the value first, then one close', async () => {
    const user = setup();
    const log: unknown[] = [];
    const add = (entry: unknown): void => void log.push(entry);
    mountView(autocompleteView({ 'onUpdate:modelValue': add, 'onUpdate:open': add }));
    await user.type(input(), 'ch');
    await user.click(outside());
    await gone();
    expect(input().value).toBe('ch');
    expect(log).toEqual([true, 'c', 'ch', false]);
  });

  it.each(['Tab', 'Enter'])('takes the option with the typed text on %s', async (key) => {
    const user = setup();
    const log: unknown[] = [];
    const add = (entry: unknown): void => void log.push(entry);
    mountView(autocompleteView({ 'onUpdate:modelValue': add, 'onUpdate:open': add }));
    await user.type(input(), 'cherry');
    await user.keyboard(`{${key}}`);
    await gone();
    expect(input().value).toBe('Cherry');
    expect(log.slice(-2)).toEqual(['Cherry', false]);
  });

  it('adds the text to a multiple value, with Enter without a submit and when the user leaves', async () => {
    const user = setup();
    const events = record();
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountView(() => h('form', { onSubmit }, autocompleteView({ multiple: true, name: 'fruit', ...events.props })()));
    await user.type(input(), 'Kiwi{Enter}');
    expect(input().value).toBe('');
    await user.type(input(), 'apple');
    await user.click(outside());
    await gone();
    expect(events.values).toEqual([['Kiwi'], ['Kiwi', 'Apple']]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(data('fruit')).toEqual(['Kiwi', 'Apple']);
  });

  it('submits the option with Enter, and a reset brings the first value back', async () => {
    const user = setup();
    const sent: unknown[] = [];
    const onSubmit = (event: Event): void => {
      event.preventDefault();
      sent.push(data('fruit')[0]);
    };
    mountView(() => h('form', { onSubmit }, autocompleteView({ name: 'fruit', defaultValue: 'Apple' })()));
    await user.clear(input());
    await user.type(input(), 'cherry');
    // The browser renders between the keydown and the submit; `user-event` does not, so the submit is sent here.
    await fireEvent.keyDown(input(), { key: 'Enter' });
    must(document.querySelector('form')).requestSubmit();
    expect(sent).toEqual(['Cherry']);
    await user.clear(input());
    await user.type(input(), 'Kiwi');
    await user.click(outside());
    await settle();
    expect(data('fruit')).toEqual(['Kiwi']);
    must(document.querySelector('form')).reset();
    await settle();
    expect(input().value).toBe('Apple');
    expect(data('fruit')).toEqual(['Apple']);
  });

  it('holds a typed text next to objects, and the functions get objects only', async () => {
    const user = setup();
    const city = ref<City | string | null>(null);
    mountView(() =>
      h(
        'form',
        autocompleteView(
          {
            name: 'city',
            modelValue: city.value,
            'onUpdate:modelValue': (value: City | string | null) => {
              city.value = value;
            },
            itemToStringValue: (at: City) => at.id.toFixed(),
            by: (a: City, b: City) => a.id.toFixed() === b.id.toFixed(),
          },
          { items: () => option(oslo, 'Oslo'), input: { displayValue: (at: City) => at.name.trim() } },
        )(),
      ),
    );
    await user.type(input(), 'osl');
    await user.click(outside());
    await gone();
    expect([city.value, input().value, data('city')]).toEqual(['osl', 'osl', ['osl']]);
    await user.type(input(), 'o');
    await user.click(outside());
    await gone();
    expect([city.value, input().value, data('city')]).toEqual([oslo, 'Oslo', ['1']]);
  });

  it('has the text in the type of the value, unless requireSelection is true', () => {
    expectTypeOf<AutocompleteValueOf<City>>().toEqualTypeOf<City | string | null>();
    expectTypeOf<AutocompleteValueOf<City, true>>().toEqualTypeOf<readonly (City | string)[]>();
    expectTypeOf<AutocompleteValueOf<City, false, true>>().toEqualTypeOf<City | null>();
    expectTypeOf<AutocompleteValueOf<City, true, true>>().toEqualTypeOf<readonly City[]>();
  });
});

describe('Autocomplete: the list goes away', () => {
  it.each([
    ['a press outside', false],
    ['requireSelection', true],
  ])('keeps its options until it is gone, %s', async (_name, requireSelection) => {
    const user = setup();
    const end = holdExit();
    mountView(autocompleteView({ requireSelection }));
    await user.type(input(), 'ap');
    await settle();
    expect(shown()).toEqual(['Apple', 'Apricot']);
    await user.click(outside());
    expect(screen.getByRole('listbox').getAttribute('data-state')).toBe('closed');
    expect(shown()).toEqual(['Apple', 'Apricot']);
    end();
    await gone();
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    await user.click(input());
    await settle();
    expect(shown()).toHaveLength(4);
  });

  it('keeps an empty list hidden', async () => {
    const user = setup();
    holdExit();
    mountView(autocompleteView({}, { empty: false }));
    await user.type(input(), 'zz');
    await user.click(outside());
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
