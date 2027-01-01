import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

/** A required group with no Form field around it. */
const page = (attributes = ''): Promise<unknown> =>
  render(
    `<form novalidate (submit)="$event.preventDefault()">
      <cck-checkbox-group aria-label="Toppings" required ${attributes}>
        <cck-checkbox submitValue="ham">Ham</cck-checkbox><cck-checkbox submitValue="corn">Corn</cck-checkbox>
      </cck-checkbox-group>
      <button type="submit">send</button>
      <button type="reset">clear</button>
    </form>`,
    { imports: [...CckCheckboxGroupImports, ...CckCheckboxImports] },
  );

const facts = (): boolean[] =>
  ['data-invalid', 'data-touched', 'data-submitted'].map((name) => screen.getByRole('group').hasAttribute(name));
const press = (name: string): Promise<void> => userEvent.setup().click(screen.getByRole('button', { name }));

describe('Checkbox group facts outside a field', () => {
  it('shows data-touched once the focus has left it, and a reset clears it', async () => {
    const user = userEvent.setup();
    await page();
    await user.tab();
    await user.tab();
    expect(facts()).toEqual([true, false, false]);
    await user.tab();
    expect(facts()).toEqual([true, true, false]);
    await press('clear');
    await waitFor(() => {
      expect(facts()).toEqual([true, false, false]);
    });
  });

  it('shows data-submitted after a submit of the form, and a reset clears it', async () => {
    await page();
    await press('send');
    expect(facts()).toEqual([true, false, true]);
    await press('clear');
    await waitFor(() => {
      expect(facts()).toEqual([true, false, false]);
    });
  });

  it('shows a passed touched and submitted', async () => {
    await page('touched submitted');
    expect(facts()).toEqual([true, true, true]);
  });
});
