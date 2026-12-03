// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { Radio } from '../../radio';
import { RadioGroup } from '../index';

afterEach(cleanup);

const error = 'Choose a plan.';

/** The docs story: a controlled group in a required field, and a Reset that is no native reset. */
function Story(): ReactElement {
  const [plan, setPlan] = useState<string | null>(null);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <FormField label={<Label>Plan</Label>} required error={<FieldError>{error}</FieldError>}>
        <RadioGroup value={plan} onValueChange={setPlan} required>
          <Radio value="free">Free</Radio>
          <Radio value="team">Team</Radio>
        </RadioGroup>
      </FormField>
      <button type="submit">Save</button>
      <button
        type="button"
        onClick={() => {
          setPlan(null);
        }}
      >
        Reset
      </button>
    </form>
  );
}

const fieldRoot = (): Element => screen.getByRole('radiogroup').closest('.cck-form-field') ?? document.body;

describe('RadioGroup start over', () => {
  it('forgets the submit and the touch when the owner sets the value from outside', async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText(error)).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Team' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Team' }).checked).toBe(false);
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('keeps the submit while the user changes the value', async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('radio', { name: 'Team' }));
    await user.click(screen.getByRole('radio', { name: 'Free' }));
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(true);
  });
});
