// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement, type SyntheticEvent } from 'react';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { Autocomplete, type AutocompleteValueOf } from '../index';
import { Example, Fruits, gone, input, must, Opt, reasonsOf, shown, stubTopLayer } from './fixtures';

interface City {
  readonly id: number;
  readonly name: string;
}
const oslo: City = { id: 1, name: 'Oslo' };

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

const outside = (): HTMLElement => must(document.getElementById('outside'));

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
  it('keeps the typed text after a press outside and reports the value first, then one close', async () => {
    const user = userEvent.setup();
    const log: unknown[] = [];
    render(<Example onValueChange={(value) => log.push(value)} onOpenChange={(open) => log.push(open)} />);
    await user.type(input(), 'ch');
    await user.click(outside());
    await gone();
    expect(input().value).toBe('ch');
    expect(log).toEqual([true, 'c', 'ch', false]);
  });

  it.each(['Tab', 'Enter'])('takes the option with the typed text on %s', async (key) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const log: unknown[] = [];
    render(
      <Example
        onValueChange={(value, details) => {
          onValueChange(value, details);
          log.push(value);
        }}
        onOpenChange={(open) => log.push(open)}
      />,
    );
    await user.type(input(), 'cherry');
    await user.keyboard(`{${key}}`);
    await gone();
    expect(input().value).toBe('Cherry');
    expect(reasonsOf(onValueChange).at(-1)).toEqual(['Cherry', 'input']);
    expect(log.slice(-2)).toEqual(['Cherry', false]);
  });

  it('adds the text to a multiple value, with Enter without a submit and when the user leaves', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event: SyntheticEvent) => {
      event.preventDefault();
    });
    render(
      <form onSubmit={onSubmit}>
        <Example multiple name="fruit" onValueChange={onValueChange} />
      </form>,
    );
    await user.type(input(), 'Kiwi{Enter}');
    expect(input().value).toBe('');
    await user.type(input(), 'apple');
    await user.click(outside());
    await gone();
    expect(reasonsOf(onValueChange)).toEqual([
      [['Kiwi'], 'input'],
      [['Kiwi', 'Apple'], 'input'],
    ]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(new FormData(must(document.querySelector('form'))).getAll('fruit')).toEqual(['Kiwi', 'Apple']);
  });

  it('submits the option with Enter, and a reset brings the first value back', async () => {
    const user = userEvent.setup();
    const sent: unknown[] = [];
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent.push(new FormData(event.currentTarget).get('fruit'));
        }}
      >
        <Example name="fruit" defaultValue="Apple" />
      </form>,
    );
    await user.clear(input());
    await user.type(input(), 'cherry{Enter}');
    expect(sent).toEqual(['Cherry']);
    await user.clear(input());
    await user.type(input(), 'Kiwi');
    await user.click(outside());
    const form = must(document.querySelector('form'));
    expect(new FormData(form).get('fruit')).toBe('Kiwi');
    form.reset();
    await waitFor(() => {
      expect(input().value).toBe('Apple');
    });
    expect(new FormData(form).get('fruit')).toBe('Apple');
  });

  it('holds a typed text next to objects, and the functions get objects only', async () => {
    const user = userEvent.setup();
    const seen: (City | string | null)[] = [];
    function Cities(): ReactElement {
      const [city, setCity] = useState<City | string | null>(null);
      seen.push(city);
      return (
        <form>
          <Autocomplete.Root
            name="city"
            value={city}
            onValueChange={setCity}
            itemToStringLabel={(at: City) => at.name.trim()}
            itemToStringValue={(at: City) => at.id.toFixed()}
            isItemEqualToValue={(a, b) => a.id === b.id}
          >
            <Autocomplete.Input aria-label="City" />
            <Autocomplete.Content>
              <Opt value={oslo}>Oslo</Opt>
            </Autocomplete.Content>
          </Autocomplete.Root>
          <p id="outside">Outside</p>
        </form>
      );
    }
    render(<Cities />);
    const data = (): unknown => new FormData(must(document.querySelector('form'))).get('city');
    await user.type(input(), 'osl');
    await user.click(outside());
    await gone();
    expect([seen.at(-1), input().value, data()]).toEqual(['osl', 'osl', 'osl']);
    await user.type(input(), 'o');
    await user.click(outside());
    await gone();
    expect([seen.at(-1), input().value, data()]).toEqual([oslo, 'Oslo', '1']);
  });

  it('has the text in the type of the value, unless requireSelection is true', () => {
    expectTypeOf<AutocompleteValueOf<City>>().toEqualTypeOf<City | string | null>();
    expectTypeOf<AutocompleteValueOf<City, true>>().toEqualTypeOf<readonly (City | string)[]>();
    expectTypeOf<AutocompleteValueOf<City, false, true>>().toEqualTypeOf<City | null>();
    expectTypeOf<AutocompleteValueOf<City, true, true>>().toEqualTypeOf<readonly City[]>();
    const typed = (
      <Autocomplete.Root
        requireSelection
        defaultValue={oslo}
        onValueChange={(value) => {
          expectTypeOf(value).toEqualTypeOf<City | null>();
        }}
      />
    );
    expect(typed.props).toHaveProperty('requireSelection', true);
  });
});

describe('Autocomplete: the list goes away', () => {
  it.each([
    ['a press outside', false],
    ['requireSelection', true],
  ])('keeps its options until it is gone, %s', async (_name, requireSelection) => {
    const user = userEvent.setup();
    const end = holdExit();
    render(<Example requireSelection={requireSelection} />);
    await user.type(input(), 'ap');
    expect(shown()).toEqual(['Apple', 'Apricot']);
    await user.click(outside());
    expect(screen.getByRole('listbox').getAttribute('data-state')).toBe('closed');
    expect(shown()).toEqual(['Apple', 'Apricot']);
    end();
    await gone();
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    await user.click(input());
    expect(shown()).toHaveLength(4);
  });

  it('keeps an empty list hidden', async () => {
    const user = userEvent.setup();
    holdExit();
    render(
      <>
        <Fruits>
          <Opt value="Apple">Apple</Opt>
        </Fruits>
        <p id="outside">Outside</p>
      </>,
    );
    await user.type(input(), 'zz');
    await user.click(outside());
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
