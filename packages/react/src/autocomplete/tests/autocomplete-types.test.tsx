import { useState, type ReactElement } from 'react';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { Autocomplete } from '../index';

/**
 * A type test: `pnpm nx run react:typecheck` fails when a use below does not compile, or when a `@ts-expect-error` line
 * compiles. The types come from the props alone, as in the code of an app.
 */
interface City {
  readonly id: number;
  readonly name: string;
}
type Kind = 'bug' | 'task';
const oslo: City = { id: 1, name: 'Oslo' };

const drawn = (example: () => ReactElement): void => {
  expect(example).toBeTypeOf('function');
};

describe('Autocomplete value types', () => {
  it('takes a single text', () => {
    drawn(function Example() {
      const [fruit, setFruit] = useState<string | null>(null);
      const [text, setText] = useState('');
      return (
        <>
          <Autocomplete.Root value={fruit} onValueChange={setFruit} />
          <Autocomplete.Root requireSelection value={fruit} onValueChange={setFruit} />
          <Autocomplete.Root
            value={text}
            onValueChange={(value) => {
              expectTypeOf(value).toEqualTypeOf<string | null>();
              setText(value ?? '');
            }}
          />
          <Autocomplete.Root defaultValue="Apple" onValueChange={setFruit} />
          <Autocomplete.Root requireSelection defaultValue="Apple" onValueChange={setFruit} />
          <Autocomplete.Root onValueChange={setFruit} />
        </>
      );
    });
  });

  it('takes a list of texts with multiple', () => {
    drawn(function Example() {
      const [fruits, setFruits] = useState<readonly string[]>([]);
      const [list, setList] = useState<string[]>([]);
      const [on] = useState(true);
      return (
        <>
          <Autocomplete.Root multiple value={fruits} onValueChange={setFruits} />
          <Autocomplete.Root multiple requireSelection value={fruits} onValueChange={setFruits} />
          <Autocomplete.Root multiple requireSelection={on} value={fruits} onValueChange={setFruits} />
          <Autocomplete.Root
            multiple
            value={list}
            onValueChange={(value) => {
              expectTypeOf(value).toEqualTypeOf<readonly string[]>();
              setList([...value]);
            }}
          />
          <Autocomplete.Root
            multiple
            requireSelection
            defaultValue={['Apple']}
            onValueChange={(value) => {
              expectTypeOf(value).toEqualTypeOf<readonly string[]>();
            }}
          />
          <Autocomplete.Root multiple defaultValue={['Apple']} onValueChange={setFruits} />
          <Autocomplete.Root multiple onValueChange={setFruits} />
        </>
      );
    });
  });

  it('takes options of another type, with the typed text unless requireSelection is set', () => {
    drawn(function Example() {
      const [city, setCity] = useState<City | null>(oslo);
      const [cityOrText, setCityOrText] = useState<City | string | null>(oslo);
      const [cities, setCities] = useState<readonly City[]>([oslo]);
      const [citiesOrTexts, setCitiesOrTexts] = useState<readonly (City | string)[]>([oslo]);
      const [kinds, setKinds] = useState<readonly Kind[]>([]);
      return (
        <>
          <Autocomplete.Root
            requireSelection
            value={city}
            onValueChange={setCity}
            itemToStringLabel={(option) => option.name}
          />
          <Autocomplete.Root
            value={cityOrText}
            onValueChange={setCityOrText}
            itemToStringLabel={(option) => option.name}
          />
          <Autocomplete.Root
            multiple
            requireSelection
            value={cities}
            onValueChange={setCities}
            itemToStringLabel={(option) => option.name}
          />
          <Autocomplete.Root multiple value={citiesOrTexts} onValueChange={setCitiesOrTexts} />
          <Autocomplete.Root multiple requireSelection value={kinds} onValueChange={setKinds} />
          <Autocomplete.Root
            multiple
            defaultValue={cities}
            onValueChange={(value) => {
              expectTypeOf(value).toEqualTypeOf<readonly (City | string)[]>();
            }}
          />
        </>
      );
    });
  });

  it('gives the functions about an option no null when the state holds one', () => {
    drawn(function Example() {
      const [code, setCode] = useState<string | null>(null);
      return (
        <Autocomplete.Root
          value={code}
          onValueChange={setCode}
          itemToStringLabel={(value) => value.toUpperCase()}
          itemToStringValue={(value) => value.toLowerCase()}
          isItemEqualToValue={(a, b) => a.toLowerCase() === b.toLowerCase()}
          optionConfig={({ value }) => ({ disabled: value.startsWith('x') })}
        />
      );
    });
  });

  it('refuses a state of the wrong type', () => {
    drawn(function Example() {
      const [fruit, setFruit] = useState<string | null>(null);
      const [fruits, setFruits] = useState<readonly string[]>([]);
      const [city, setCity] = useState<City | null>(null);
      const [cities, setCities] = useState<readonly City[]>([]);
      return (
        <>
          {/* @ts-expect-error a single value with multiple */}
          <Autocomplete.Root multiple value={fruit} />
          {/* @ts-expect-error a list without multiple */}
          <Autocomplete.Root value={fruits} onValueChange={setFruit} />
          {/* @ts-expect-error the typed text is a value too: the state cannot hold it */}
          <Autocomplete.Root value={city} onValueChange={setCity} />
          {/* @ts-expect-error the typed texts are values too: the state cannot hold them */}
          <Autocomplete.Root multiple value={cities} onValueChange={setCities} />
          <Autocomplete.Root multiple value={fruits} onValueChange={setFruits} />
        </>
      );
    });
  });
});
