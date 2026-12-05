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

interface StoryProps {
  /** Whether the author holds `touched` and `submitted`, as a form library does. */
  readonly controlled: boolean;
}

/** A controlled group in a required field; the author's Reset is no native reset (`type="button"`). */
function Story({ controlled }: StoryProps): ReactElement {
  const [topics, setTopics] = useState<readonly string[]>([]);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const state = controlled ? { touched, submitted } : {};
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <FormField label={<Label>Topics</Label>} required error={<FieldError>{error}</FieldError>}>
        <CheckboxGroup
          value={topics}
          onValueChange={setTopics}
          {...state}
          onBlur={() => {
            setTouched(true);
          }}
        >
          <Checkbox value="news">News</Checkbox>
          <Checkbox value="security">Security</Checkbox>
        </CheckboxGroup>
      </FormField>
      <button type="submit">Save</button>
      <button
        type="button"
        onClick={() => {
          setTopics([]);
          setTouched(false);
          setSubmitted(false);
        }}
      >
        Reset
      </button>
      <button type="reset">Native reset</button>
    </form>
  );
}

const fieldRoot = (): Element => screen.getByRole('group').closest('.cck-form-field') ?? document.body;

describe('CheckboxGroup touched', () => {
  it('shows the error of the field once the focus leaves the group, and not before', async () => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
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

const shown = (): boolean => screen.queryByText(error) !== null;

describe('CheckboxGroup touched and submitted', () => {
  it('hides the error when the author sets touched and submitted to false and the list stays empty', async () => {
    const user = userEvent.setup();
    render(<Story controlled />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('hides the error after a leave with nothing checked when the author sets touched to false', async () => {
    const user = userEvent.setup();
    render(<Story controlled />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('clears the error with a native form reset after a submit', async () => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Native reset' }));
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('clears the error with a native form reset after a leave', async () => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Native reset' }));
    expect(screen.queryByText(error)).toBeNull();
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(false);
    expect(fieldRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('keeps the submitted state while the user changes the list', async () => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('checkbox', { name: 'News' }));
    await user.click(screen.getByRole('checkbox', { name: 'News' }));
    expect(fieldRoot().hasAttribute('data-submitted')).toBe(true);
    expect(screen.getByText(error)).toBeTruthy();
  });
});
