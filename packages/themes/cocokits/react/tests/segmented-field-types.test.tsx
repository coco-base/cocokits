// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { DateField, TimeField } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

// `pnpm nx run theme-cocokits-react:typecheck` fails when a case below stops compiling or a `@ts-expect-error` line
// starts to compile.
describe('themed Date field and Time field value types', () => {
  it('a Date or null state needs no cast, a text state does not take a Date back, and size is typed', () => {
    function Dates(): ReactElement {
      const [day, setDay] = useState<Date | null>(null);
      return <DateField.Root aria-label="Day" size="lg" value={day} onValueChange={setDay} />;
    }
    function Times(): ReactElement {
      const [time, setTime] = useState<Date | null>(null);
      return (
        <TimeField.Root
          aria-label="Start"
          size="sm"
          granularity="second"
          hourCycle={12}
          value={time}
          onValueChange={setTime}
        />
      );
    }
    function Texts(): ReactElement {
      const [day, setDay] = useState<string | null>('2026-12-05');
      // @ts-expect-error the change gives a Date, which a text state cannot take
      return <DateField.Root aria-label="Day" value={day} onValueChange={setDay} />;
    }
    function WrongSize(): ReactElement {
      // @ts-expect-error `xl` is no size of the theme
      return <DateField.Root aria-label="Day" size="xl" />;
    }
    const { container } = render(
      themed(
        <>
          <Dates />
          <Times />
          <Texts />
          <WrongSize />
        </>,
      ),
    );
    expect(container.querySelectorAll('.cck-date-field')).toHaveLength(3);
    expect(container.querySelectorAll('.cck-time-field')).toHaveLength(1);
  });
});
