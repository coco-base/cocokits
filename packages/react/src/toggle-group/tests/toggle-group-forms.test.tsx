// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { Toggle } from '../../toggle';
import { ToggleGroup, type ToggleGroupChangeDetails } from '../index';
import { must } from '../../internal/tests/choice-fixtures';
import { Example, pressedNames, type ExampleProps, type GroupValue } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const toggles = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toggle')];
const toggle = (name: string): HTMLElement => must(toggles().find((element) => element.textContent === name));
const root = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-toggle-group'));
const form = (): HTMLFormElement => must(document.querySelector('form'));
const hidden = (): HTMLInputElement[] => [...document.querySelectorAll<HTMLInputElement>('input')];

function Form(props: ExampleProps): ReactElement {
  return (
    <form>
      <Example {...props} strictMode={false} />
      <button type="reset">reset</button>
    </form>
  );
}

describe('ToggleGroup hidden inputs', () => {
  it('renders nothing without a name and not required', () => {
    render(<Form defaultValue="bold" />);
    expect(hidden()).toHaveLength(0);
  });

  it('submits one entry per pressed value under the name and none when empty', async () => {
    render(<Form name="format" multiple />);
    expect([...new FormData(form()).getAll('format')]).toEqual([]);
    await userEvent.click(toggle('Underline'));
    await userEvent.click(toggle('Bold'));
    expect(new FormData(form()).getAll('format')).toEqual(['underline', 'bold']);
    await userEvent.click(toggle('Underline'));
    expect(new FormData(form()).getAll('format')).toEqual(['bold']);
  });

  it('submits the pressed value of a single group', async () => {
    render(<Form name="align" />);
    await userEvent.click(toggle('Italic'));
    expect(new FormData(form()).getAll('align')).toEqual(['italic']);
    await userEvent.click(toggle('Italic'));
    expect(new FormData(form()).getAll('align')).toEqual([]);
  });

  it('blocks the submit while required and empty, shows the invalid state and focuses the tab stop', async () => {
    render(<Form required name="align" />);
    expect(form().checkValidity()).toBe(false);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    expect(root().getAttribute('aria-required')).toBe('true');
    expect(root().hasAttribute('data-required')).toBe(true);
    form().requestSubmit();
    await nextTask();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(root().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(toggle('Bold'));
    await userEvent.click(toggle('Italic'));
    expect(form().checkValidity()).toBe(true);
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });

  it('renders the blocking input for a required group without a name', () => {
    render(<Form required />);
    expect(hidden()).toHaveLength(1);
    expect(hidden()[0]?.required).toBe(true);
    expect(hidden()[0]?.value).toBe('');
  });

  it('does not put aria-required or aria-invalid on a multiple group, only data-*', () => {
    render(<Form required multiple touched />);
    const group = screen.getByRole('group');
    expect(group.hasAttribute('aria-required')).toBe(false);
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(group.hasAttribute('data-required')).toBe(true);
    expect(group.hasAttribute('data-invalid')).toBe(true);
  });

  it('ties the hidden inputs to the form attribute', () => {
    render(<Example name="x" form="outside" defaultValue="bold" />);
    expect(hidden().map((input) => input.getAttribute('form'))).toEqual(['outside']);
  });

  it('shows the invalid state only after the user left the group', async () => {
    const user = userEvent.setup();
    render(<Example required />);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    toggle('Bold').focus();
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-invalid')).toBe(true);
  });

  it('shows the invalid state at once for touched and lets submitted false win', () => {
    const { rerender } = render(<Example required touched />);
    expect(root().hasAttribute('data-invalid')).toBe(true);
    rerender(<Example required submitted={false} />);
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });
});

describe('ToggleGroup form reset and fieldset', () => {
  it('restores the mount value on reset and reports once, only when the value changed', async () => {
    const onValueChange = vi.fn<(value: GroupValue, details: ToggleGroupChangeDetails) => void>();
    render(<Form defaultValue="bold" onValueChange={onValueChange} />);
    await userEvent.click(toggle('Underline'));
    onValueChange.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(pressedNames(root())).toEqual(['Bold']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe('bold');
    expect(onValueChange.mock.calls[0]?.[1].reason).toBe('form-reset');
    onValueChange.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('restores a list in a multiple group and compares it as data', async () => {
    const onValueChange = vi.fn();
    render(<Form multiple defaultValue={['bold']} name="f" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(toggle('Italic'));
    onValueChange.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(['bold']);
    expect(new FormData(form()).getAll('f')).toEqual(['bold']);
  });

  it.each([
    { turned: 'on', from: false, empty: [], change: ['italic'] },
    { turned: 'off', from: true, empty: null, change: 'italic' },
  ])(
    'after multiple turned $turned, reports nothing on reset while untouched and still resets a real change',
    async ({ from, empty, change }) => {
      const onValueChange = vi.fn<(value: GroupValue, details: ToggleGroupChangeDetails) => void>();
      const { rerender } = render(<Form multiple={from} onValueChange={onValueChange} />);
      rerender(<Form multiple={!from} onValueChange={onValueChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'reset' }));
      await nextTask();
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.click(toggle('Italic'));
      expect(pressedNames(root())).toEqual(['Italic']);
      await userEvent.click(screen.getByRole('button', { name: 'reset' }));
      await nextTask();
      expect(pressedNames(root())).toEqual([]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([change, empty]);
    },
  );

  it('reports a reset of a controlled group once, and clears submitted and touched', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Form required value="bold" onValueChange={onValueChange} />);
    rerender(<Form required value="italic" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe('bold');
  });

  it('restores a controlled null group to null, not to the default value', async () => {
    const onValueChange = vi.fn();
    render(<Form value={null} defaultValue="bold" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'reset' }));
    await nextTask();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disables every Toggle of a disabling fieldset', () => {
    render(
      <fieldset disabled>
        <Example strictMode={false} />
      </fieldset>,
    );
    expect(toggles().every((element) => (element as HTMLButtonElement).disabled)).toBe(true);
    expect(toggles().every((element) => element.hasAttribute('data-disabled'))).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(root().getAttribute('aria-disabled')).toBe('true');
  });

  it('follows the disabled state of the fieldset', async () => {
    const view = (disabled: boolean): ReactElement => (
      <fieldset disabled={disabled}>
        <Example strictMode={false} />
      </fieldset>
    );
    const { rerender } = render(view(false));
    expect(root().hasAttribute('data-disabled')).toBe(false);
    rerender(view(true));
    await waitFor(() => {
      expect(root().getAttribute('aria-disabled')).toBe('true');
    });
    rerender(view(false));
    await waitFor(() => {
      expect(root().hasAttribute('data-disabled')).toBe(false);
    });
    expect(root().hasAttribute('aria-disabled')).toBe(false);
  });

  it('is not disabled while only its Toggles are disabled by their own prop', () => {
    render(
      <fieldset>
        <ToggleGroup aria-label="Format">
          <Toggle value="a" disabled>
            A
          </Toggle>
        </ToggleGroup>
      </fieldset>,
    );
    expect(root().hasAttribute('data-disabled')).toBe(false);
    expect(root().hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('ToggleGroup in a FormField', () => {
  it('is named by the Label through aria-labelledby and described by the hint and the error', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <FormField
        label={<Label>Format</Label>}
        hint={<Hint>Pick some.</Hint>}
        error={<FieldError>Pick one.</FieldError>}
      >
        <ToggleGroup>
          <Toggle value="a">A</Toggle>
        </ToggleGroup>
      </FormField>,
    );
    const label = screen.getByText('Format');
    expect(label.hasAttribute('for')).toBe(false);
    expect(root().getAttribute('aria-labelledby')).toBe(label.id);
    expect(root().id).toMatch(/-control$/);
    expect(root().getAttribute('aria-describedby')).toContain(screen.getByText('Pick some.').id);
    expect(warn).not.toHaveBeenCalled();
  });

  it('takes the disabled and required facts of the field', () => {
    render(
      <FormField label={<Label>Format</Label>} disabled required>
        <ToggleGroup>
          <Toggle value="a">A</Toggle>
        </ToggleGroup>
      </FormField>,
    );
    expect(root().getAttribute('aria-disabled')).toBe('true');
    expect(root().getAttribute('aria-required')).toBe('true');
    expect((toggles()[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the invalid state only after the group was left', async () => {
    const user = userEvent.setup();
    render(
      <>
        <FormField label={<Label>Format</Label>} error={<FieldError>Pick one.</FieldError>}>
          <ToggleGroup required>
            <Toggle value="a">A</Toggle>
          </ToggleGroup>
        </FormField>
        <button type="button">after</button>
      </>,
    );
    expect(screen.queryByText('Pick one.')).toBeNull();
    toggles()[0]?.focus();
    await user.tab();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(screen.getByText('Pick one.')).toBeTruthy();
  });
});
