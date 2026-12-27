// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { stubTopLayer } from '../../autocomplete/tests/fixtures';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { ChipList } from '../../chip-list';
import { FormField } from '../../form-field';
import { Input } from '../../input';
import { Label } from '../../label';
import { NumberField } from '../../number-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';
import { must, nextTask } from './choice-fixtures';
import { rows, tree } from './disabled-while-focused-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Takes the focus from the control. jsdom ignores `blur()` on a disabled element, so the focus goes through a button. */
function loseFocus(): void {
  const button = screen.getByText('after');
  button.focus();
  button.blur();
}

/**
 * Does what Chromium does when a commit of React disables the `fieldset` around the focused element: the blur fires
 * inside that commit, where React ignores events. The cleanup of a layout effect runs in the same phase. Render it
 * after the `fieldset`, so the `fieldset` is disabled first.
 */
function BlurInCommit({ disabled }: { readonly disabled: boolean }): null {
  useLayoutEffect(() => {
    if (disabled) return undefined;
    return loseFocus;
  }, [disabled]);
  return null;
}

/** Renders the control, focuses the target and returns the setter for the disabled fieldset. */
function setup(control: (disabled: boolean) => ReactElement, target: string): (disabled: boolean) => void {
  const ui = (disabled: boolean): ReactElement => (
    <>
      {control(disabled)}
      <BlurInCommit disabled={disabled} />
      <button type="button">after</button>
    </>
  );
  const view = render(ui(false));
  act(() => {
    must(view.container.querySelector<HTMLElement>(target)).focus();
  });
  return (disabled) => {
    view.rerender(ui(disabled));
  };
}

const settle = (): Promise<void> => act(nextTask);

describe('the blur work of a control that a fieldset disables while it has the focus', () => {
  it.each(rows)('$name: runs once, after the commit, when React ignored the blur', async (row) => {
    const onBlur = vi.fn();
    const setDisabled = setup((disabled) => tree(row, 'fieldset', disabled, onBlur), row.target);
    const field = screen.getByTestId('field');
    expect(field.hasAttribute('data-focused')).toBe(true);
    setDisabled(true);
    expect(document.activeElement).toBe(document.body);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(field.hasAttribute('data-touched')).toBe(true);
    setDisabled(false);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(field.hasAttribute('data-focused')).toBe(false);
  });

  it.each(rows)('$name: runs once when the control is enabled again at once', async (row) => {
    const onBlur = vi.fn();
    const setDisabled = setup((disabled) => tree(row, 'fieldset', disabled, onBlur), row.target);
    const field = screen.getByTestId('field');
    setDisabled(true);
    setDisabled(false);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(field.hasAttribute('data-touched')).toBe(true);
    expect(field.hasAttribute('data-focused')).toBe(false);
  });

  it.each(rows)('$name: keeps data-focused when the focus is back before the blur work runs', async (row) => {
    const onBlur = vi.fn();
    const setDisabled = setup((disabled) => tree(row, 'fieldset', disabled, onBlur), row.target);
    const field = screen.getByTestId('field');
    setDisabled(true);
    setDisabled(false);
    act(() => {
      must(field.querySelector<HTMLElement>(row.target)).focus();
    });
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(field.hasAttribute('data-focused')).toBe(true);
  });

  it.each(rows)('$name: runs once for a blur that React heard, by Tab or after its own disabled', async (row) => {
    const onBlur = vi.fn();
    const ui = (disabled: boolean): ReactElement => (
      <>
        {tree(row, 'own prop', disabled, onBlur)}
        <button type="button">after</button>
      </>
    );
    const view = render(ui(false));
    const target = must(screen.getByTestId('field').querySelector<HTMLElement>(row.target));
    act(() => {
      target.focus();
    });
    await userEvent.setup().tab();
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    act(() => {
      target.focus();
    });
    view.rerender(ui(true));
    act(loseFocus);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(2);
  });

  it('NumberField: commits the typed number and reports it once', async () => {
    const onValueChange = vi.fn();
    const setDisabled = setup(
      (disabled) => (
        <fieldset disabled={disabled}>
          <NumberField.Root defaultValue={5} onValueChange={onValueChange}>
            <NumberField.Input aria-label="Quantity" />
          </NumberField.Root>
        </fieldset>
      ),
      'input',
    );
    const user = userEvent.setup();
    await user.clear(screen.getByRole('spinbutton'));
    await user.keyboard('42');
    setDisabled(true);
    expect(onValueChange).not.toHaveBeenCalled();
    await settle();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(42, expect.objectContaining({ reason: 'input-blur' }));
  });

  it.each([
    { name: 'alone', suggested: false },
    { name: 'inside an Autocomplete', suggested: true },
  ])('ChipList $name: adds the typed text and reports it once', async ({ suggested }) => {
    const onValueChange = vi.fn();
    const list = <ChipList aria-label="Tags" defaultValue={['a']} addOnBlur onValueChange={onValueChange} />;
    const setDisabled = setup(
      (disabled) => (
        <fieldset disabled={disabled}>{suggested ? <Autocomplete.Root>{list}</Autocomplete.Root> : list}</fieldset>
      ),
      'input',
    );
    await userEvent.setup().keyboard('bb');
    setDisabled(true);
    await settle();
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(['a', 'bb'], expect.objectContaining({ reason: 'add' }));
  });
});

describe('the blur work of a group whose focused item a fieldset disables', () => {
  interface GroupRow {
    readonly name: string;
    readonly target: string;
    readonly group: (onBlur: () => void, onItemBlur: () => void) => ReactElement;
  }
  const groups: readonly GroupRow[] = [
    {
      name: 'RadioGroup',
      target: 'input',
      group: (onBlur, onItemBlur) => (
        <RadioGroup onBlur={onBlur}>
          <Radio value="a" onBlur={onItemBlur}>
            A
          </Radio>
          <Radio value="b">B</Radio>
        </RadioGroup>
      ),
    },
    {
      name: 'CheckboxGroup',
      target: 'input',
      group: (onBlur, onItemBlur) => (
        <CheckboxGroup onBlur={onBlur}>
          <Checkbox value="a" onBlur={onItemBlur}>
            A
          </Checkbox>
          <Checkbox value="b">B</Checkbox>
        </CheckboxGroup>
      ),
    },
    {
      name: 'ToggleGroup',
      target: 'button',
      group: (onBlur, onItemBlur) => (
        <ToggleGroup onBlur={onBlur}>
          <Toggle value="a" onBlur={onItemBlur}>
            A
          </Toggle>
          <Toggle value="b">B</Toggle>
        </ToggleGroup>
      ),
    },
  ];
  const inField = (group: ReactElement, disabled: boolean): ReactElement => (
    <fieldset disabled={disabled}>
      <FormField data-testid="field" label={<Label>Name</Label>}>
        {group}
      </FormField>
    </fieldset>
  );

  it.each(groups)('$name: runs once, after the commit, when React ignored the blur', async ({ target, group }) => {
    const onBlur = vi.fn();
    const onItemBlur = vi.fn();
    const setDisabled = setup((disabled) => inField(group(onBlur, onItemBlur), disabled), target);
    const field = screen.getByTestId('field');
    setDisabled(true);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onItemBlur).toHaveBeenCalledTimes(1);
    expect(field.hasAttribute('data-touched')).toBe(true);
    setDisabled(false);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onItemBlur).toHaveBeenCalledTimes(1);
  });

  it.each(groups)('$name: runs once for a blur that React heard', async ({ target, group }) => {
    const onBlur = vi.fn();
    const onItemBlur = vi.fn();
    render(inField(group(onBlur, onItemBlur), false));
    const item = must(screen.getByTestId('field').querySelector<HTMLElement>(target));
    act(() => {
      item.focus();
      item.blur();
    });
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onItemBlur).toHaveBeenCalledTimes(1);
  });

  const parents = [
    { name: 'RadioGroup', Group: RadioGroup },
    { name: 'CheckboxGroup', Group: CheckboxGroup },
    { name: 'ToggleGroup', Group: ToggleGroup },
  ] as const;

  it.each(parents)('$name: a control inside keeps data-focused when the focus is back at once', async ({ Group }) => {
    const onBlur = vi.fn();
    const onInputBlur = vi.fn();
    const setDisabled = setup(
      (disabled) =>
        inField(
          <Group onBlur={onBlur}>
            <Input aria-label="Other" data-testid="other" onBlur={onInputBlur} />
          </Group>,
          disabled,
        ),
      '[data-testid="other"]',
    );
    const other = screen.getByTestId('other');
    expect(other.hasAttribute('data-focused')).toBe(true);
    setDisabled(true);
    setDisabled(false);
    act(() => {
      other.focus();
    });
    await settle();
    expect(document.activeElement).toBe(other);
    expect(other.hasAttribute('data-focused')).toBe(true);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onInputBlur).toHaveBeenCalledTimes(1);
  });

  it.each(parents)('$name: runs once when the focus was on a native button inside', async ({ Group }) => {
    const onBlur = vi.fn();
    const setDisabled = setup(
      (disabled) =>
        inField(
          <Group onBlur={onBlur}>
            <button type="button" data-testid="all">
              Select all
            </button>
          </Group>,
          disabled,
        ),
      '[data-testid="all"]',
    );
    setDisabled(true);
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('field').hasAttribute('data-touched')).toBe(true);
  });
});
