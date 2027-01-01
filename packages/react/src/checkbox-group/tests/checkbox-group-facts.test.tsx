// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup, type CheckboxGroupProps } from '../index';

afterEach(cleanup);

/** A required group with no Form field around it. */
function Page(props: CheckboxGroupProps): ReactElement {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <CheckboxGroup aria-label="Toppings" required {...props}>
        <Checkbox value="ham">Ham</Checkbox>
        <Checkbox value="corn">Corn</Checkbox>
      </CheckboxGroup>
      <button type="submit">send</button>
      <button type="reset">clear</button>
    </form>
  );
}

const facts = (): boolean[] =>
  ['data-invalid', 'data-touched', 'data-submitted'].map((name) => screen.getByRole('group').hasAttribute(name));
const press = (name: string): Promise<void> => userEvent.setup().click(screen.getByRole('button', { name }));

describe('CheckboxGroup facts outside a field', () => {
  it('shows data-touched once the focus has left it, and a reset clears it', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.tab();
    await user.tab();
    expect(facts()).toEqual([true, false, false]);
    await user.tab();
    expect(facts()).toEqual([true, true, false]);
    await press('clear');
    expect(facts()).toEqual([true, false, false]);
  });

  it('shows data-submitted after a submit of the form, and a reset clears it', async () => {
    render(<Page />);
    await press('send');
    expect(facts()).toEqual([true, false, true]);
    await press('clear');
    expect(facts()).toEqual([true, false, false]);
  });

  it('shows a passed touched and submitted, also on the server', () => {
    const html = renderToString(<Page touched submitted />);
    const root = /<div\b[^>]*role="group"[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toContain('data-touched=""');
    expect(root).toContain('data-submitted=""');
  });
});
