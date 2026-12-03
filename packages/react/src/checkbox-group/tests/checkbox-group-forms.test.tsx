// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { CheckboxGroup } from '../index';

afterEach(cleanup);

const error = 'Pick one.';

/** The docs story: a controlled group in a required field, and a Reset that is no native reset. */
function Story(): ReactElement {
  const [topics, setTopics] = useState<readonly string[]>([]);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <FormField label={<Label>Topics</Label>} required error={<FieldError>{error}</FieldError>}>
        <CheckboxGroup value={topics} onValueChange={setTopics}>
          <Checkbox value="news">News</Checkbox>
          <Checkbox value="security">Security</Checkbox>
        </CheckboxGroup>
      </FormField>
      <button type="submit">Save</button>
      <button
        type="button"
        onClick={() => {
          setTopics([]);
        }}
      >
        Reset
      </button>
    </form>
  );
}

const fieldRoot = (): Element => screen.getByRole('group').closest('.cck-form-field') ?? document.body;

describe('CheckboxGroup touched', () => {
  it('shows the error of the field once the focus leaves the group, and not before', async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Security' }));
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(screen.getByText(error)).toBeTruthy();
    expect(fieldRoot().hasAttribute('data-touched')).toBe(true);
  });
});

describe('CheckboxGroup start over', () => {
  it('forgets the submit and the touch when the owner sets the value from outside', async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText(error)).toBeTruthy();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(true);
    await user.click(screen.getByRole('checkbox', { name: 'News' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole<HTMLInputElement>('checkbox', { name: 'News' }).checked).toBe(false);
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('keeps the submit while the user changes the value', async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('checkbox', { name: 'News' }));
    await user.click(screen.getByRole('checkbox', { name: 'News' }));
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(true);
    expect(screen.getByText(error)).toBeTruthy();
  });
});
