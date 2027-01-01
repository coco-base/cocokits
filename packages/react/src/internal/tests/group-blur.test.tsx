// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type FocusEvent, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { Chip } from '../../chip';
import { ChipList } from '../../chip-list';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';

afterEach(cleanup);

interface AuthorProps {
  readonly touched: boolean;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
}

const groups: readonly { readonly name: string; readonly draw: (props: AuthorProps) => ReactElement }[] = [
  {
    name: 'CheckboxGroup',
    draw: (props) => (
      <CheckboxGroup {...props}>
        <Checkbox value="a">A</Checkbox>
        <Checkbox value="b">B</Checkbox>
      </CheckboxGroup>
    ),
  },
  {
    name: 'RadioGroup',
    draw: (props) => (
      <RadioGroup {...props}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </RadioGroup>
    ),
  },
  {
    name: 'ToggleGroup',
    draw: (props) => (
      <ToggleGroup {...props}>
        <Toggle value="a">A</Toggle>
        <Toggle value="b">B</Toggle>
      </ToggleGroup>
    ),
  },
  {
    name: 'ChipList',
    draw: (props) => (
      <ChipList {...props} value={['a', 'b']} invalid>
        <Chip>a</Chip>
        <Chip>b</Chip>
      </ChipList>
    ),
  },
];

/** The author keeps `touched` and sets it in `onBlur`, as a form library does. */
function Story({ draw, log }: { draw: (props: AuthorProps) => ReactElement; log: string[] }): ReactElement {
  const [touched, setTouched] = useState(false);
  const onBlur = (event: FocusEvent<HTMLElement>): void => {
    log.push(event.type);
    setTouched(true);
  };
  return (
    <>
      <FormField required error={<FieldError>Pick one.</FieldError>}>
        {draw({ touched, onBlur })}
      </FormField>
      <button type="button">after</button>
    </>
  );
}

const fieldTouched = (): boolean => document.querySelector('.cck-form-field')?.hasAttribute('data-touched') === true;

describe.each(groups)('$name onBlur', ({ draw }) => {
  it('is called once when the focus leaves the group, and not while it moves inside', async () => {
    const user = userEvent.setup();
    const log: string[] = [];
    render(<Story draw={draw} log={log} />);
    const inside = [
      ...document.querySelectorAll<HTMLElement>('.cck-form-field input:not([type="hidden"]), .cck-form-field button'),
    ];
    expect(inside.length).toBeGreaterThan(1);
    for (const element of inside) {
      act(() => {
        element.focus();
      });
    }
    expect(log).toEqual([]);
    expect(fieldTouched()).toBe(false);
    expect(screen.queryByText('Pick one.')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(log).toEqual(['blur']);
    expect(fieldTouched()).toBe(true);
    expect(screen.getByText('Pick one.')).toBeTruthy();
  });
});

describe('onBlur of a group with an overlay', () => {
  it('is called once when the focus goes into the overlay, and not when it leaves the overlay', () => {
    const log: string[] = [];
    render(
      <>
        <ToggleGroup aria-label="Format" onBlur={() => log.push('blur')}>
          <Toggle value="a">A</Toggle>
          {createPortal(<button type="button">in the overlay</button>, document.body)}
        </ToggleGroup>
        <button type="button">after</button>
      </>,
    );
    for (const name of ['A', 'in the overlay', 'after']) {
      act(() => {
        screen.getByText(name).closest('button')?.focus();
      });
    }
    expect(log).toEqual(['blur']);
  });
});
