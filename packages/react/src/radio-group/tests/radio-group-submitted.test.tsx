// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { Radio } from '../../radio';
import { RadioGroup } from '../index';

afterEach(cleanup);

const error = 'Choose a plan.';

interface StoryProps {
  /** Whether the author holds `touched` and `submitted`, as a form library does. */
  readonly controlled: boolean;
}

/** A required group in a field; the author's Reset is no native reset (`type="button"`). */
function Story({ controlled }: StoryProps): ReactElement {
  const [plan, setPlan] = useState<string | null>(null);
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
      <FormField label={<Label>Plan</Label>} required error={<FieldError>{error}</FieldError>}>
        <RadioGroup
          value={plan}
          onValueChange={setPlan}
          required
          {...state}
          onBlur={() => {
            setTouched(true);
          }}
        >
          <Radio value="free">Free</Radio>
          <Radio value="team">Team</Radio>
        </RadioGroup>
      </FormField>
      <button type="submit">Save</button>
      <button
        type="button"
        onClick={() => {
          setPlan(null);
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

const group = (): HTMLElement => screen.getByRole('radiogroup');
const shown = (): boolean => group().hasAttribute('data-invalid') && screen.queryByText(error) !== null;

describe('RadioGroup submitted', () => {
  it('hides the error when the author sets touched and submitted to false and the value stays empty', async () => {
    const user = userEvent.setup();
    render(<Story controlled />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(group().hasAttribute('data-invalid')).toBe(false);
    expect(screen.queryByText(error)).toBeNull();
  });

  it('hides the error after a leave with nothing checked when the author sets touched to false', async () => {
    const user = userEvent.setup();
    render(<Story controlled />);
    await user.tab();
    await user.tab();
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(group().hasAttribute('data-invalid')).toBe(false);
    expect(screen.queryByText(error)).toBeNull();
  });

  it.each([
    [
      'a submit',
      async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Save' })),
    ],
    ['a leave', async (user: ReturnType<typeof userEvent.setup>) => user.tab().then(async () => user.tab())],
  ])('clears the error with a native form reset after %s', async (_name, act) => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
    await act(user);
    expect(shown()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Native reset' }));
    expect(group().hasAttribute('data-invalid')).toBe(false);
    expect(screen.queryByText(error)).toBeNull();
  });

  it('keeps the submitted state while the user changes the value', async () => {
    const user = userEvent.setup();
    render(<Story controlled={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('radio', { name: 'Team' }));
    await user.click(screen.getByRole('radio', { name: 'Free' }));
    expect(group().closest('.cck-form-field')?.hasAttribute('data-submitted')).toBe(true);
  });

  it('renders the invalid state on the server for a submitted required group with no value', () => {
    const html = renderToString(
      <RadioGroup aria-label="Plan" required submitted>
        <Radio value="free">Free</Radio>
      </RadioGroup>,
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('data-invalid=""');
  });

  it('lets a submitted of false win over a submit of the form', async () => {
    const user = userEvent.setup();
    render(
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <RadioGroup aria-label="Plan" required submitted={false}>
          <Radio value="free">Free</Radio>
        </RadioGroup>
        <button type="submit">Save</button>
      </form>,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(group().hasAttribute('data-invalid')).toBe(false);
  });
});
